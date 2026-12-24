#!/usr/bin/env python3
"""Daily AI news editor for the timeline.

Antigravity CLI (agy) can only search the web and answer in JSON. It cannot run commands
or open files or pages. It picks stories, this script fetches their pages, and agy writes
from that text. A second pass and the checks below decide what is good enough.
With --publish the result goes to master. Without it the script only prints the result.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
import hashlib
from html import unescape
import ipaddress
import json
import os
from pathlib import Path
import re
import socket
from string import Template
import subprocess
import sys
import tempfile
import time
from urllib.parse import parse_qs, quote_plus, urlsplit
import urllib.request

import narrate
from collect_feeds import DATA_DIR, EVENTS_PATH, ROOT, norm_title, parse_feed
from publish_feeds import url_key
from validate_db import VALID_CATEGORIES, VALID_REGIONS, valid_date, valid_source

HERE = Path(__file__).resolve().parent
STATUS_PATH = DATA_DIR / "editor-status.json"
# Tried in order. Low-cost models: one Opus run used a quarter of a weekly allowance.
MODELS = os.environ.get("TIMELINE_MODELS", "gemini-helium-high,claude-sonnet-5-5-low").split(",")
RESERVE = 0.10  # Leave this share of each allowance for other work.
SHORT_WINDOW, LONG_WINDOW, MAX_WINDOW = 5, 14, 21  # Days of news to consider.
MAX_ADD = 6  # Per run. Longer windows get twice as much, so a backlog clears at once.
MAX_CHANGE = 6
MAX_LANDMARKS = 8  # Significance 5 entries per month, as in validate_db.py.
PAGE_CHARS = 6000  # Text per page shown to the writer and the reviewer.
LOCKDOWN = {"permissions": {"allow": [], "ask": [], "deny": [
    "command(*)", "unsandboxed(*)", "read_file(*)", "write_file(*)", "read_url(*)", "execute_url(*)", "mcp(*)"]}}

NEWS_QUERIES = [
    "Anthropic OR Claude AI", "OpenAI", "Google DeepMind OR Gemini AI",
    "Meta AI model OR xAI OR Microsoft AI model OR Amazon AI model",
    "DeepSeek OR Qwen OR Moonshot Kimi OR Zhipu OR MiniMax AI model",
    "Mistral AI OR Sakana AI OR Cohere OR Falcon AI model", "open-weight AI model release",
    "AI mathematics proof OR conjecture", "AI scientific discovery physics OR biology OR chemistry",
    "AI cryptography OR encryption", "AI cyberattack OR AI-discovered vulnerability",
    "AI safety evaluation OR rogue AI model", "frontier AI lawsuit OR executive order OR regulation",
    "AI chip export controls law", "AI voice OR video OR image model launch",
    "major cyberattack OR data breach government",
]

TEXT_FIELDS = {
    "title": {"type": "string", "minLength": 4, "maxLength": 140},
    "shortTitle": {"type": "string", "minLength": 2, "maxLength": 28},
    "tldr": {"type": "string", "minLength": 20, "maxLength": 290},
    "details": {"type": "array", "minItems": 1, "maxItems": 2, "items": {"type": "string", "minLength": 10, "maxLength": 320}},
    "category": {"type": "string", "enum": sorted(VALID_CATEGORIES)},
    "region": {"type": "string", "enum": sorted(VALID_REGIONS)},
    "significance": {"type": "integer", "minimum": 2, "maximum": 5},
    "sources": {"type": "array", "maxItems": 3, "items": {
        "type": "object", "required": ["label", "url"],
        "properties": {"label": {"type": "string"}, "url": {"type": "string"}}}},
}
URLS = {"type": "array", "maxItems": 3, "items": {"type": "string"}}
SCOUT_SCHEMA = {
    "type": "object", "required": ["add", "promote", "hide"],
    "properties": {
        "add": {"type": "array", "items": {
            "type": "object", "required": ["headline", "date", "why", "urls", "coverage"],
            "properties": {"coverage": URLS, "headline": {"type": "string"}, "date": {"type": "string"}, "why": {"type": "string"}, "urls": URLS}}},
        "promote": {"type": "array", "items": {
            "type": "object", "required": ["id", "why", "urls"],
            "properties": {"id": {"type": "string"}, "why": {"type": "string"}, "urls": URLS}}},
        "hide": {"type": "array", "items": {
            "type": "object", "required": ["id", "why"],
            "properties": {"id": {"type": "string"}, "why": {"type": "string"}}}},
    },
}
WRITER_SCHEMA = {
    "type": "object", "required": ["add", "promote", "left_out"],
    "properties": {
        "left_out": {"type": "array", "items": {
            "type": "object", "required": ["story", "reason"],
            "properties": {"story": {"type": "string"}, "reason": {"type": "string"}}}},
        "add": {"type": "array", "items": {
            "type": "object", "required": ["date", "org", *TEXT_FIELDS],
            "properties": {"date": {"type": "string"}, "org": {"type": "string"}, **TEXT_FIELDS}}},
        "promote": {"type": "array", "items": {
            "type": "object", "required": ["id", *TEXT_FIELDS],
            "properties": {"id": {"type": "string"}, **TEXT_FIELDS}}},
    },
}
REVIEW_SCHEMA = {
    "type": "object", "required": ["reviews"],
    "properties": {"reviews": {"type": "array", "items": {
        "type": "object", "required": ["item", "publish", "reason"],
        "properties": {"item": {"type": "integer"}, "publish": {"type": "boolean"}, "reason": {"type": "string"},
                       **{key: TEXT_FIELDS[key] for key in ("title", "tldr", "details")}}}}},
}


# --- Fetching -------------------------------------------------------------------------

def public_https(url):
    """The AI chooses these links, so never let one reach this server's own network."""
    if not valid_source(url, True):
        return False
    try:
        addresses = {info[4][0] for info in socket.getaddrinfo(urlsplit(url).hostname, 443)}
        return bool(addresses) and all(ipaddress.ip_address(a.split("%")[0]).is_global for a in addresses)
    except (OSError, ValueError):
        return False


class PublicRedirects(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not public_https(newurl):
            raise ValueError("redirect to a non-public address")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def fetch(url, limit=3 * 1024 * 1024):
    if not public_https(url):
        raise ValueError("not a public HTTPS link")
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; link-checker/1.0)"})
    with urllib.request.build_opener(PublicRedirects).open(request, timeout=20) as response:
        return response.geturl(), response.read(limit)


def read_page(url):
    """The page's real address and readable text, with no text if it cannot be opened."""
    try:
        # Web search often returns temporary redirect links. Keep the address they lead to.
        url, raw = fetch(url)
    except Exception:
        return url, ""
    url = re.sub(r"[?&]utm_[^#]*", "", url).split("#")[0]
    raw = raw.decode("utf-8", "replace")
    raw = re.sub(r"(?is)<(script|style|noscript|svg|nav|header|footer)\b.*?</\1>", " ", raw)
    # Skip menus and related links when the page marks its article.
    raw = max(re.findall(r"(?is)<(?:article|main)\b.*?</(?:article|main)>", raw), key=len, default="") or raw
    text = " ".join(unescape(re.sub(r"(?s)<[^>]+>", " ", raw)).split())
    return url, text if len(text) >= 400 else ""


def news_leads(today, days):
    """Recent headlines from a broad news search, so coverage does not depend on a fixed feed list."""
    def search(query):
        url = f"https://news.google.com/rss/search?q={quote_plus(f'({query}) when:{days}d')}&hl=en-US&gl=US&ceid=US:en"
        for wait in (15, 0):
            try:
                return parse_feed(fetch(url)[1])[:20 + 2 * days]
            except Exception as exc:
                error = exc
                time.sleep(wait)
        print(f"News search failed for {query!r}: {error}")
        return []

    leads = {}
    with ThreadPoolExecutor(max_workers=2) as pool:
        for items in pool.map(search, NEWS_QUERIES):
            for item in items:
                try:
                    day = parsedate_to_datetime(item["published"]).date()
                except (TypeError, ValueError):
                    continue
                if today - timedelta(days=days) <= day <= today:
                    leads.setdefault(norm_title(item["title"]), f"{day} | {' '.join(item['title'].split())[:170]}")
    return sorted(leads.values(), reverse=True)


def find_articles(pick, today):
    """Look up direct links, first for the exact headlines the scout saw and then for the story itself."""
    def search(text):
        try:
            items = parse_feed(fetch(f"https://www.bing.com/news/search?q={quote_plus(text)}&format=rss")[1])
        except Exception:
            return []
        found = []
        for item in items:
            url = parse_qs(urlsplit(item["url"]).query).get("url", [item["url"]])[0]
            try:
                recent = today - timedelta(days=MAX_WINDOW) <= parsedate_to_datetime(item["published"]).date() <= today
            except (TypeError, ValueError):
                continue
            if recent and not re.search(r"(^|\.)(msn|bing)\.com$", urlsplit(url).hostname or ""):
                found.append((norm_title(item["title"]), url))
        return found

    links = []
    for headline in pick.get("coverage", [])[:3]:
        title = headline.split(" | ")[-1].rsplit(" - ", 1)[0]
        links += [url for name, url in search(title) if name[:35] == norm_title(title)[:35]][:1]
    return links or [url for _, url in search(pick["headline"])[:2]]


def window_days(status, today):
    """Five days normally, two weeks on Mondays, and longer after an outage so nothing is lost."""
    try:
        gap = (today - datetime.fromisoformat(status["last_run"]).date()).days
    except (KeyError, TypeError, ValueError):
        return LONG_WINDOW
    return min(MAX_WINDOW, max(gap + SHORT_WINDOW - 1, LONG_WINDOW if today.weekday() == 0 else SHORT_WINDOW))


# --- Asking the AI --------------------------------------------------------------------

def limits(days):
    scale = 2 if days > SHORT_WINDOW else 1
    return MAX_ADD * scale, MAX_CHANGE * scale


def remaining():
    """Share of the tightest limit left for each allowance, or nothing if agy cannot say."""
    try:
        run = subprocess.run(["agy", "usage", "--json"], capture_output=True, text=True, timeout=60)
        groups = json.loads(run.stdout)["command"]["data"]["groups"]
        return {("gemini" if g["name"].startswith("Gemini") else "other"): min(b.get("remaining_fraction", 0) for b in g["buckets"]) for g in groups}
    except (OSError, subprocess.SubprocessError, ValueError, KeyError, TypeError):
        return {}


models_used = []  # For the commit message and the status file.


def ask(prompt, schema, minutes, step):
    """Run one locked-down agy prompt and return its structured answer."""
    prompt = f"AI timeline: {step}\n\n{prompt}"  # Antigravity uses the first line as the conversation title.
    message = json.dumps({"event": "user", "message": {"content": prompt}}) + "\n"
    left = remaining()
    for model in MODELS:
        share = left.get("gemini" if model.startswith("gemini") else "other", 1)
        if share < RESERVE:
            print(f"{model}: only {share:.0%} of its allowance is left, so it was not used")
            continue
        command = ["agy", "--no-server", "--settings", json.dumps(LOCKDOWN), "--disable-slash-commands",
                   "--model", model, "--json-schema", json.dumps(schema), "--print-timeout", f"{minutes}m",
                   "--input-format", "stream-json", "--output-format", "stream-json"]
        print(f"{step}: {model} is working on it now")
        with tempfile.TemporaryDirectory() as empty:
            try:
                run = subprocess.run(command, input=message, capture_output=True, text=True, cwd=empty, timeout=minutes * 60 + 60)
            except subprocess.TimeoutExpired:
                print(f"{model}: timed out")
                continue
        result = {}
        for line in run.stdout.splitlines():
            try:
                event = json.loads(line)
            except ValueError:
                continue
            if event.get("event") == "result":
                result = event["result"]
        answer = result.get("structured_output")
        # agy can exit 0 without a usable answer, so check the content.
        if result.get("status") == "SUCCESS" and isinstance(answer, dict) and all(k in answer for k in schema["required"]):
            print(f"{step}: {model} finished in {result.get('duration_seconds', 0):.0f}s, {result.get('usage', {}).get('total_tokens', 0):,} tokens")
            if model not in models_used:
                models_used.append(model)
            return answer
        print(f"{model}: {result.get('error') or run.stderr.strip()[-300:] or 'no usable answer'}")
    raise SystemExit("No model returned a usable answer. Timeline unchanged.")


def timeline_lines(doc, since):
    return "\n".join(
        f"{e['id']} | {e['date']} | {'shown' if e.get('highlight') is not False else 'hidden'} | "
        f"{'open' if e.get('automated') and not e.get('edited') else 'locked'} | {e['category']} | {e['title']}"
        for e in doc["events"] if e["date"] >= since.isoformat())


def is_open(event):
    """Only untouched automatic entries may change. Curated and edited ones are final."""
    return bool(event and event.get("automated") and not event.get("verified") and not event.get("edited"))


def write_entries(doc, picks, today, days=LONG_WINDOW, read=read_page, find=find_articles):
    """Fetch the pages behind the chosen stories, then have the entries written from that text."""
    by_id = {e["id"]: e for e in doc["events"]}
    max_add, max_change = limits(days)
    new = picks["add"][:max_add + 4]
    with ThreadPoolExecutor(max_workers=2) as pool:
        stories = [("add", p, "", [*p["urls"][:3], *more]) for p, more in zip(new, pool.map(lambda p: find(p, today), new))]
    for pick in picks["promote"][:max_change]:
        if is_open(old := by_id.get(pick["id"])):
            feed_text = " ".join([old["title"], old["tldr"], *old["details"]])
            stories.append(("promote", pick, feed_text, [old["sources"][0]["url"], *pick["urls"][:2]]))
    urls = list(dict.fromkeys(url for story in stories for url in story[3]))
    with ThreadPoolExecutor(max_workers=8) as pool:
        found = dict(zip(urls, pool.map(read, urls)))
    pages = dict(found.values())
    blocks = []
    for kind, pick, feed_text, links in stories:
        opened = list(dict.fromkeys(found[u][0] for u in links if found[u][1]))[:4]
        if not opened and not feed_text:
            print(f"SKIPPED: {pick['headline'][:90]}: none of its pages opened ({', '.join(links)[:200]})")
            continue
        label = f"new story: {pick['headline']} (about {pick['date']})" if kind == "add" else f"rewrite of {pick['id']} ({by_id[pick['id']]['date']})"
        blocks.append(f"### {label}\nWhy it was picked: {pick['why']}\n" + (f"Feed text: {feed_text}\n" if feed_text else "")
                      + "\n".join(f"Page {u}\n{pages[u][:PAGE_CHARS]}" for u in opened))
    if not blocks:
        return {"add": [], "promote": [], "left_out": []}, pages
    prompt = Template((HERE / "writer_prompt.md").read_text(encoding="utf-8")).substitute(today=today, stories="\n\n".join(blocks))
    return ask(prompt, WRITER_SCHEMA, 20, "Step 2 of 3, writing entries"), pages


# --- Checking proposals ---------------------------------------------------------------

def text_problem(item):
    """Check the wording limits again. The schema given to the model is only a request."""
    for key, rule in TEXT_FIELDS.items():
        value = item.get(key)
        if rule["type"] == "string":
            if not isinstance(value, str) or not value.strip() or re.search(r"[<>]|https?://", value):
                return f"bad {key}"
            if "enum" in rule and value not in rule["enum"]:
                return f"bad {key}"
            if not rule.get("minLength", 0) <= len(value.strip()) or len(value) > rule.get("maxLength", 999):
                return f"{key} has the wrong length"
        elif rule["type"] == "integer" and (type(value) is not int or not rule["minimum"] <= value <= rule["maximum"]):
            return f"bad {key}"
    details = item.get("details")
    if (not isinstance(details, list) or not 1 <= len(details) <= 2
            or not all(isinstance(d, str) and 10 <= len(d.strip()) <= 320 and not re.search(r"[<>]|https?://", d) for d in details)):
        return "bad details"
    return None


def good_sources(item):
    """Specific article links only: no homepages, search results or malformed links."""
    sources = item.get("sources")
    if not isinstance(sources, list):
        return []
    return [{"label": s["label"].strip()[:80], "url": s["url"]} for s in sources[:3]
            if isinstance(s, dict) and isinstance(s.get("label"), str) and s["label"].strip()
            and valid_source(s.get("url"), True) and urlsplit(s["url"]).path.strip("/")
            and not re.search(r"\.(txt|json|xml)$", urlsplit(s["url"]).path)
            and not re.search(r"(^|\.)(google|bing|duckduckgo)\.com$", urlsplit(s["url"]).hostname or "")]


def unsupported_numbers(item, text):
    """Figures in the entry that appear in none of its sources."""
    claim = " ".join([item["title"], item["tldr"], *item["details"]])
    known = set(re.findall(r"\d+(?:\.\d+)*", text.replace(",", "")))
    numbers = re.findall(r"\d+(?:\.\d+)*", re.sub(r"(?<=\d),(?=\d{3})", "", claim))
    return [n for n in numbers if n not in known and not (n.isdigit() and (int(n) <= 31 or 2020 <= int(n) <= 2035))]


def wording_problem(item, text):
    """A fault the reviewer can correct, so that one bad figure does not cost the whole story."""
    missing = unsupported_numbers(item, text)
    return text_problem(item) or (f"figures not found in its sources ({', '.join(missing[:4])})" if missing else "")


def check_proposals(doc, answer, today, pages, days=LONG_WINDOW):
    """Return (accepted items with their source text, notes on what was turned down)."""
    since = today - timedelta(days=days)
    max_add, max_change = limits(days)
    by_id = {e["id"]: e for e in doc["events"]}
    urls = {url_key(s["url"]) for e in doc["events"] for s in e["sources"]}
    titles = {norm_title(e["title"]) for e in doc["events"]}
    accepted = []
    notes = [f"{str(i.get('story'))[:90]}: writer left it out ({str(i.get('reason'))[:160]})" for i in answer.get("left_out") or [] if isinstance(i, dict)]

    def open_target(item):
        old = by_id.get(item.get("id"))
        return old if is_open(old) and old["date"] >= since.isoformat() else None

    for kind, limit in (("add", max_add), ("promote", max_change)):
        for item in (answer.get(kind) or [])[:limit]:
            if not isinstance(item, dict):
                continue
            name = str(item.get("title"))[:90]
            old = open_target(item) if kind == "promote" else None
            problem = text_problem(item)
            if not problem and kind == "promote" and not old:
                problem = "entry is locked, too old or missing"
            if not problem and kind == "add":
                if not valid_date(item.get("date")) or not since <= date.fromisoformat(item["date"]) <= today:
                    problem = "date is outside the window"
                elif not isinstance(item.get("org"), str) or not 2 <= len(item["org"].strip()) <= 60:
                    problem = "bad org"
                elif norm_title(item["title"]) in titles:
                    problem = "title is already on the timeline"
            if problem:
                notes.append(f"{name}: {problem}")
                continue
            # Publish only links that this script opened itself.
            sources = [s for s in good_sources(item) if pages.get(s["url"])]
            text = "\n".join(pages[s["url"]][:PAGE_CHARS] for s in sources)
            if kind == "promote":
                feed_page = pages.get(old["sources"][0]["url"], "")[:PAGE_CHARS]
                text = "\n".join([old["title"], old["tldr"], *old["details"], feed_page, text])
            elif not sources:
                notes.append(f"{name}: no source page opened")
                continue
            # Different stories can share a general page, such as a lab's repository.
            sources = [s for s in sources if url_key(s["url"]) not in urls]
            if kind == "add" and not sources:
                notes.append(f"{name}: its sources are already on the timeline")
                continue
            accepted.append({**item, "kind": kind, "sources": sources, "text": text})
            titles.add(norm_title(item["title"]))
            urls.update(url_key(s["url"]) for s in sources)
    for item in (answer.get("hide") or [])[:max_change]:
        if isinstance(item, dict) and (old := open_target(item)) and old.get("highlight") is not False:
            accepted.append({"kind": "hide", "id": old["id"], "title": old["title"]})
    return accepted, notes


def review(doc, items, today, days=LONG_WINDOW):
    """A second, offline pass compares each entry with the text of its sources."""
    keep, notes = [i for i in items if i["kind"] == "hide"], []
    pending = [i for i in items if i["kind"] != "hide"]
    for _ in range(2):  # The second round is only for entries that still break a rule.
        if pending:
            approved, pending, turned_down = review_round(doc, pending, today, days)
            keep += approved
            notes += turned_down
    return keep, notes + [f"{i['title'][:90]}: {wording_problem(i, i['text'])}" for i in pending]


def review_round(doc, written, today, days):
    """Return (approved, still breaking a rule, notes on what was turned down)."""
    blocks = [f"### Item {n}\nKind: {'rewrite of existing entry ' + i['id'] if i['kind'] == 'promote' else 'new entry'}\n"
              f"Date: {i.get('date', 'unchanged')}\nTitle: {i['title']}\nSummary: {i['tldr']}\n"
              f"Must be corrected: {wording_problem(i, i['text']) or 'nothing found'}\n"
              f"Details: {' '.join(i['details'])}\nSource links: {', '.join(s['url'] for s in i['sources'])}\n"
              f"Source text:\n{i['text']}" for n, i in enumerate(written)]
    prompt = Template((HERE / "review_prompt.md").read_text(encoding="utf-8")).substitute(
        today=today, items="\n\n".join(blocks), timeline=timeline_lines(doc, today - timedelta(days=days + 3)))
    verdicts = {r["item"]: r for r in ask(prompt, REVIEW_SCHEMA, 15, "Step 3 of 3, checking entries")["reviews"]}
    approved, again, notes = [], [], []
    for n, item in enumerate(written):
        verdict = verdicts.get(n, {"publish": False, "reason": "not reviewed"})
        fixed = {**item, **{key: verdict[key] for key in ("title", "tldr", "details") if verdict.get(key)}}
        if verdict["publish"] is True:
            (again if wording_problem(fixed, item["text"]) else approved).append(fixed)
        else:
            notes.append(f"{item['title'][:90]}: reviewer said no ({verdict['reason'][:160]})")
    return approved, again, notes


# --- Applying and publishing ----------------------------------------------------------

def apply_items(doc, items, today):
    """Apply accepted items. Safe to repeat on a newer copy of the timeline."""
    events = doc["events"]
    by_id = {e["id"]: e for e in events}
    urls = {url_key(s["url"]) for e in events for s in e["sources"]}
    added = changed = 0

    def significance(value, day, current=None):
        month = sum(e["significance"] == 5 and e["date"][:7] == day[:7] and e is not current for e in events)
        return 4 if value == 5 and month >= MAX_LANDMARKS else value

    for item in items:
        if item["kind"] == "add":
            if any(url_key(s["url"]) in urls for s in item["sources"]):
                continue
            # The same ID the feed collector would use, so permalinks never split.
            event_id = "feed-" + hashlib.sha256(item["sources"][0]["url"].encode()).hexdigest()[:16]
            day = date.fromisoformat(item["date"])
            event = {
                "id": event_id, "date": item["date"], "dateLabel": day.strftime("%b %d, %Y").replace(" 0", " "),
                "title": item["title"].strip(), "shortTitle": item["shortTitle"].strip(),
                "category": item["category"], "region": item["region"], "org": item["org"].strip(),
                "significance": significance(item["significance"], item["date"]), "highlight": True,
                "tldr": item["tldr"].strip(), "details": [d.strip() for d in item["details"]], "related": [],
                "sources": item["sources"], "automated": True, "verified": False, "edited": True,
            }
            events.append(event)
            by_id[event_id] = event
            urls.update(url_key(s["url"]) for s in item["sources"])
            added += 1
            continue
        old = by_id.get(item["id"])
        if not is_open(old):
            continue
        if item["kind"] == "hide":
            old.update(highlight=False, significance=min(old["significance"], 2), edited=True)
        else:
            old.update({k: item[k] for k in ("title", "shortTitle", "tldr", "details", "category", "region")},
                       significance=significance(item["significance"], old["date"], old), highlight=True, edited=True)
            old["sources"].extend(s for s in item["sources"] if url_key(s["url"]) not in urls)
        changed += 1
    if added or changed:
        events.sort(key=lambda e: e["date"])
        doc["updated_at"] = max(doc["updated_at"], today.isoformat())
    return added, changed


def git(*args, check=True):
    return subprocess.run(["git", "-C", str(ROOT), *args], check=check, capture_output=True, text=True)


def save(path, data):
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def publish(items, today):
    """Commit to master. If the feed bot got there first, start again from its version."""
    for _ in range(3):
        doc = json.loads(EVENTS_PATH.read_text(encoding="utf-8"))
        before = {e["id"] for e in doc["events"]}
        added, changed = apply_items(doc, items, today)
        if not before <= {e["id"] for e in doc["events"]}:
            raise SystemExit("An entry disappeared. Nothing published.")
        if added or changed:
            save(EVENTS_PATH, doc)
        save(STATUS_PATH, {"last_run": datetime.now(timezone.utc).isoformat(timespec="seconds"), "added": added, "changed": changed, "models": models_used})
        checks = [[sys.executable, str(HERE / "validate_db.py")],
                  [sys.executable, "-m", "unittest", "discover", "-s", str(HERE)]]
        for command in checks:
            result = subprocess.run(command, cwd=ROOT, capture_output=True, text=True)
            if result.returncode:
                git("checkout", "--", ".")
                raise SystemExit(f"Checks failed. Nothing published.\n{(result.stdout + result.stderr)[-1500:]}")
        git("add", "--", str(EVENTS_PATH), str(STATUS_PATH))
        git("commit", "-m", f"Update AI timeline from daily AI editor ({added} added, {changed} changed) using {', '.join(models_used)}")
        if git("push", "origin", "HEAD:master", check=False).returncode == 0:
            print(f"Published: {added} added, {changed} changed.")
            return
        # Always return to a clean copy, even offline, so the next run can start.
        git("fetch", "origin", "master", check=False)
        git("reset", "--hard", "origin/master")
    raise SystemExit("Could not push after three tries. Nothing published.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--publish", action="store_true", help="Commit and push accepted changes to master")
    parser.add_argument("--report", type=Path, help="Also save the full result as JSON")
    parser.add_argument("--days", type=int, choices=range(1, MAX_WINDOW + 1), metavar="N", help="Look back N days instead of choosing automatically")
    args = parser.parse_args()
    if args.publish:
        # publish() may reset this checkout, so refuse to run where there is other work.
        git("fetch", "origin", "master")
        if git("status", "--porcelain", "--untracked-files=no").stdout.strip() or git("rev-list", "origin/master..HEAD").stdout.strip():
            raise SystemExit("This checkout has local changes. Use a separate clone for publishing.")
        git("merge", "--ff-only", "origin/master")

    today = datetime.now(timezone.utc).date()
    doc = json.loads(EVENTS_PATH.read_text(encoding="utf-8"))
    days = args.days or window_days(json.loads(STATUS_PATH.read_text(encoding="utf-8")) if STATUS_PATH.exists() else {}, today)
    leads = news_leads(today, days)
    print(f"Looking back {days} days, with {len(leads)} headlines to consider.")
    max_add, max_change = limits(days)
    prompt = Template((HERE / "scout_prompt.md").read_text(encoding="utf-8")).substitute(
        today=today, since=today - timedelta(days=days), max_add=max_add, max_change=max_change,
        timeline=timeline_lines(doc, today - timedelta(days=days + 3)), leads="\n".join(leads))
    picks = ask(prompt, SCOUT_SCHEMA, 30, "Step 1 of 3, choosing stories")
    written, pages = write_entries(doc, picks, today, days)
    items, notes = check_proposals(doc, {**written, "hide": picks["hide"]}, today, pages, days)
    items, more = review(doc, items, today, days)
    for item in items:
        print(f"{item['kind'].upper()}: {item.get('date', item.get('id'))} {item['title']}")
    for note in notes + more:
        print(f"SKIPPED: {note}")
    if args.report:
        save(args.report, {"picks": picks, "written": written, "accepted": [{k: v for k, v in i.items() if k != "text"} for i in items], "skipped": notes + more})
    if args.publish:
        publish(items, today)
        try:
            narrate.publish()
        except Exception as error:  # The entries are already live, and the next run records them.
            print(f"Audio: not recorded this time ({error})")


if __name__ == "__main__":
    main()
