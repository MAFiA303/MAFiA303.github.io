#!/usr/bin/env python3
"""Publish recent feed reports to the live timeline. No review queue or API key."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
import hashlib
from html import unescape
import json
import re
import textwrap
from urllib.parse import parse_qsl, urlencode, urljoin, urlsplit

from collect_feeds import EVENTS_PATH, FEEDS, HIGH_SIGNAL_PATTERNS, fetch_feed, norm_title, score_item, strip_html
from highlights import LAB_FEEDS, LAUNCH, PRODUCT, VERSION, highlight_lane, release_key

FEED_URLS = {name: url for name, url, _, _ in FEEDS}
AI_NEWS_FEEDS = {
    "TechCrunch AI", "The Verge AI", "Ars Technica AI",
    "Hugging Face Blog", "Simon Willison", "Import AI (Jack Clark)",
    "Interconnects (Nathan Lambert)", "Ahead of AI (Sebastian Raschka)", "Zvi Mowshowitz",
}
RESEARCH_TOPICS = re.compile(
    r"\b(lean\s*4|theorem prov(?:ers?|ing)|formal proofs?|mathematical reasoning|frontiermath|"
    r"recursive self[- ]improvement|alphaevolve|alphaproof|riemann hypothesis|millennium prize|"
    r"model safety|frontier (?:models?|AI)|post[- ]quantum cryptography)\b", re.I)
# Some syndication endpoints use a different host from their articles.
ARTICLE_HOSTS = {
    "raw.githubusercontent.com": "www.anthropic.com",
    "rss.arxiv.org": "arxiv.org",
    "googleprojectzero.blogspot.com": "projectzero.google",
    "cloudblog.withgoogle.com": "cloud.google.com",
    "feeds.feedburner.com": "thehackernews.com",
}


def article_url(feed, raw):
    """Accept HTTPS article links on the configured publisher's host only."""
    base = urlsplit(FEED_URLS[feed])
    if not raw or re.search(r'[\s\x00-\x1f\x7f<>"\\]', raw):
        return None
    try:
        url = urlsplit(urljoin(base.geturl(), raw) if raw.startswith("/") else raw)
    except ValueError:
        return None
    host = "mistral.ai" if feed == "Mistral Releases" else ARTICLE_HOSTS.get(base.hostname, base.hostname)
    if url.scheme != "https" or url.netloc.lower() != host or not url.path.strip("/"):
        return None
    if host == "github.com" and not url.path.startswith(base.path.removesuffix(".atom") + "/"):
        return None
    return url.geturl()


def url_key(url):
    parts = urlsplit(url)
    params = [(k, v) for k, v in parse_qsl(parts.query)
              if not k.lower().startswith("utm_") and k not in {"fbclid", "gclid"}]
    # Each changelog entry has its own permalink on the same page.
    if parts.hostname == "api-docs.deepseek.com":
        return (parts.hostname, parts.path, parts.fragment)
    return (parts.netloc.lower().removeprefix("www."), parts.path.rstrip("/"), urlencode(sorted(params)))


def publication_day(raw):
    try:
        try:
            timestamp = datetime.fromisoformat(raw.replace("Z", "+00:00"))
        except ValueError:
            timestamp = parsedate_to_datetime(raw)
        if timestamp.tzinfo is None:
            timestamp = timestamp.replace(tzinfo=timezone.utc)
        return timestamp.astimezone(timezone.utc).date()
    except (ValueError, TypeError, OverflowError):
        return None


def clean(text):
    return re.sub(r"[‐‑]", "-", strip_html(unescape(text)).strip())


def short_title(title, lane):
    # Keep the topic visible on the chart even after a long newsletter prefix.
    version = VERSION.search(title)
    if lane == "models" and version and len(title) > 28 and len(version[0]) <= 28:
        return version[0]
    topic = re.sub(r"^(?:Introducing|Meet the new|New updates to) ", "", title, flags=re.I)
    if lane != "security" and len(title) > 28:
        for pattern, weight in HIGH_SIGNAL_PATTERNS:
            match = re.search(pattern, title, re.I)
            if weight >= 2 and match and match.end() > 28:
                topic = re.split(r"[?:!]|, ", title[match.start():], maxsplit=1)[0]
                break
    label = textwrap.shorten(topic, width=28, placeholder="…")
    return re.sub(r"\s+(?:and|a|the|of|for|in|to)…$", "…", label, flags=re.I)


def additional_topic(feed, category, title, summary):
    """Require a relevant headline, with extra context from a lab's own announcement."""
    if feed in {"Anthropic Research", "METR (Time Horizons)"} and re.search(
            r"\b(agents?|capabilities|AI|economic index)\b", title, re.I):
        return "math-rsi"
    if feed == "Hugging Face Blog" and re.search(
            r"\b(LLMs?|models?|generat\w+|inference|speech recognition)\b", title, re.I):
        return "models"
    if (feed in LAB_FEEDS and re.search(r"\b(?:introduc(?:e|es|ing)|release[sd]?|launch(?:ed|es)?)\b", summary, re.I)
            and re.search(r"\b(?:coding agent|research assistant|developer tool)\b", summary, re.I)):
        return "models"
    if feed in LAB_FEEDS and re.search(
            r"\b(superintelligence|recursive self[- ]improvement|evolving agents|AI safety|AI refusal|frontier AI|"
            r"formal proofs?|theorem proving|mathematical reasoning|AI research)\b", title, re.I):
        return "math-rsi"
    if feed in {"Epoch AI", "METR (Time Horizons)"} and re.search(
            r"\b(benchmark\w*|evaluat\w*|frontier AI|capabilities|global compute|AI (?:chips|data centers))\b", title, re.I):
        return "math-rsi"
    if (re.search(r"\b(AI|machine learning|neural networks?)\b", title, re.I)
            and re.search(r"\b(proteins?|materials|molecular|molecules?|fusion|proofs?|theorems?|physics|cipher)\b", title, re.I)):
        return "math-rsi"
    if category == "security" and not feed.startswith("arXiv"):
        if re.search(r"\b(ransomware|self[- ]spreading|actively exploited|critical (?:\w+ ){0,2}(?:flaw|vulnerability)|"
                     r"hijacked|compromised|supply[- ]chain|AI[- ](?:driven|fueled) attacks?)\b", title, re.I):
            return "security"
    if feed in LAB_FEEDS and LAUNCH.search(title) and PRODUCT.search(f"{title} {summary}"):
        return "models"
    if feed in AI_NEWS_FEEDS:
        if PRODUCT.search(title) and re.search(r"\b(now lets|now has|expands|upgrade)\b", title, re.I):
            return "models"
        if re.search(r"\bAI(?:[- ]powered)? cyberattacks?\b", title, re.I):
            return "security"
        if re.search(r"\b(AI safety|AI research|AI training data|train AI|model evaluation)\b", title, re.I):
            return "math-rsi"
        if re.search(r"\b(system cards?|(?:OpenAI|Anthropic|Google|DeepSeek)[’'s ]+Model \d+)\b", title, re.I):
            return "models"
        if LAUNCH.search(title) and PRODUCT.search(title):
            return "models"
    return None


def make_event(feed, category, region, item, today):
    day = publication_day(item["published"])
    if not day or not today - timedelta(days=2) <= day <= today:
        return None
    url = article_url(feed, item["url"])
    if not url:
        return None
    title = clean(item["title"])
    summary = re.sub(r"^arXiv:\S+ Announce Type: .*? Abstract: ", "", clean(item["summary"]))
    summary = re.sub(r"^(?:Summary |Introduction |Background and Objectives[.:]|[（(]＊?日本語は英文の後に[）)])\s*", "", summary)
    summary = re.sub(r" +([,.;:!?])", r"\1", summary)
    summary = re.sub(r"\s+The post\s+.*$", "", summary)
    summary = re.sub(r"\s*\[(?:\.\.\.|…)\]$", "", summary)
    if "/customer-stories/" in urlsplit(url).path or not norm_title(title) or len(title) < 4 or len(summary) < 20:
        return None
    if re.match(r"^\W*recap:", title, re.I) or re.match(r"^[.#][\w-]+\s*\{", summary):
        return None
    # arXiv can carry hundreds of papers per day. Model mentions alone are insufficient.
    paper = feed.startswith("arXiv")
    if paper and not RESEARCH_TOPICS.search(title):
        return None
    score, lane, location = score_item(title, summary, category)
    if score == 0:
        return None
    lead = highlight_lane(feed, category, title, summary)
    if lead:
        lane = lead
    elif paper:
        lane = category
    elif score < 3 or score_item(title, "", category)[0] < 3:
        lane = additional_topic(feed, category, title, summary)
        if not lane:
            return None

    # Keyword density is useful for discovery, but does not measure importance.
    priority = 4 if lead == "models" and feed in LAB_FEEDS else 3
    if lead == "models" and feed in LAB_FEEDS:
        # Prefer the lab's region unless the headline specifies a launch market.
        market = re.search(r"\b(?:now available|launches|rolls out) in (India|China|Europe|Canada|Russia)\b", title, re.I)
        location = market[1].title() if market else region
    if lane == "security":
        # The actor and publisher can be in different places from the affected systems.
        location = "US" if re.search(r"\bU\.?S\.? (?:government|federal|state)\b", title, re.I) else "Global"
        region = "Global"

    title = textwrap.shorten(title, width=140, placeholder="…")
    short = short_title(title, lane)
    if len(short) < 2:
        return None
    # Prefer complete sentences in the excerpt, including when the feed was clipped.
    sentences = re.split(r'(?<=[.!?])\s+(?=[A-Z"])', summary)
    if 20 <= len(sentences[0]) <= 290 and (len(item["summary"]) < 320 or sentences[0].endswith((".", "!", "?"))):
        tldr = sentences[0]
        details = sentences[1:2] if len(sentences) > 1 and sentences[1].endswith((".", "!", "?")) else []
    else:
        excerpt = summary.rsplit(" ", 1)[0] + "…" if len(item["summary"]) == 320 else summary
        tldr = textwrap.shorten(excerpt, width=280, placeholder="…")
        details = []
    if (lead and len(tldr) < 90 and details and len(tldr) + len(details[0]) < 290):
        tldr += " " + details.pop(0)
    if len(tldr) < 20:
        return None
    return {
        "id": "feed-" + hashlib.sha256(url.encode()).hexdigest()[:16],
        "date": day.isoformat(),
        "dateLabel": day.strftime("%b %d, %Y").replace(" 0", " "),
        "title": title, "shortTitle": short,
        "category": lane, "region": region if location == "Global" else location,
        "org": feed, "significance": priority if lead else 2, "highlight": bool(lead),
        "tldr": tldr, "details": details, "related": [],
        "sources": [{"label": feed, "url": url}],
        "automated": True, "verified": False,
    }


def incident_key(event):
    """Combine same-day coverage only when a security incident has a clear identifier."""
    if event["category"] != "security":
        return None
    title = event["title"]
    day = event["date"]
    name = re.search(r"\b([A-Z][\w-]+) (?i:ransomware)\b", title)
    if name and re.search(r"\b(arrest\w*|disrupt\w*|take(?:s )?down|take down|dismantl\w*|seiz\w*)\b", title, re.I):
        return day, "ransomware operation", name[1].lower()
    company = re.match(r"([A-Z][\w.-]+) (?i:discloses|reports|notifies|confirms|warns)\b", title)
    if company and "data breach" in title.lower():
        return day, "breach", company[1].lower()
    if re.search(r"\bself-spreading\b", title, re.I):
        cve = re.search(r"\bCVE-\d{4}-\d+\b", " ".join([title, event["tldr"], *event["details"]]))
        if cve:
            return day, "self-spreading", cve[0]
    return None


def update_events(doc, results, today):
    """Accept distinct recent reports, including late arrivals. Never replace curated milestones."""
    events = doc["events"]
    by_url = {url_key(s["url"]): ev for ev in events for s in ev["sources"]}
    titles = {norm_title(ev["title"]): ev for ev in events}
    incidents = {key: ev for ev in events if (key := incident_key(ev))}

    releases = {key: ev for ev in events if (key := release_key(ev))}
    candidates = []
    for feed, category, region, items, error in results:
        if error:
            continue
        for item in items:
            ev = make_event(feed, category, region, item, today)
            if ev:
                candidates.append(ev)

    changed = set()
    # Consider newest first, breaking ties by relevance then configured feed order.
    candidates.sort(key=lambda e: (e["date"], e["significance"]), reverse=True)
    seen_urls = set()
    for ev in candidates:
        source = ev["sources"][0]
        key = url_key(source["url"])
        if key in seen_urls:
            continue
        seen_urls.add(key)
        title = norm_title(ev["title"])
        old = by_url.get(key)
        if old:
            # Accept corrections only for our own uncurated copy of the same article.
            if (not old.get("automated") or old.get("verified") or old.get("edited") or old["org"] != ev["org"]
                    or old["date"] != ev["date"] or titles.get(title, old) is not old):
                continue
            fields = ("title", "shortTitle", "tldr", "details", "category", "region", "highlight", "significance")
            updates = {field: ev[field] for field in fields}
            if all(old.get(k) == value for k, value in updates.items()):
                continue
            titles.pop(norm_title(old["title"]), None)
            releases.pop(release_key(old), None)
            old.update(updates)
            if release_key(old):
                releases[release_key(old)] = old
            titles[title] = old
            changed.add(old["id"])
        else:
            if title in titles:
                continue
            release = release_key(ev)
            incident = incident_key(ev)
            existing = releases.get(release) or incidents.get(incident)
            if existing:
                if existing.get("automated") and not existing.get("verified") and existing["org"] != ev["org"]:
                    if release and not existing.get("edited") and ev["significance"] > existing["significance"]:
                        # The lab may publish after a news outlet. Keep the original permalink.
                        former_sources = existing["sources"]
                        titles.pop(norm_title(existing["title"]), None)
                        existing.update(ev, id=existing["id"])
                        existing["sources"].extend(former_sources)
                        titles[title] = existing
                    else:
                        existing["sources"].append(source)
                    by_url[key] = existing
                    changed.add(existing["id"])
                continue
            events.append(ev)
            by_url[key] = titles[title] = ev
            if incident:
                incidents[incident] = ev
            if release:
                releases[release] = ev
            changed.add(ev["id"])

    if changed:
        events.sort(key=lambda ev: ev["date"])
        doc["updated_at"] = today.isoformat()
    return len(changed)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true", help="Preview changes without writing events.json")
    args = parser.parse_args()
    doc = json.loads(EVENTS_PATH.read_text(encoding="utf-8"))
    with ThreadPoolExecutor(max_workers=10) as pool:
        results = list(pool.map(fetch_feed, FEEDS))
    for name, _, _, _, error in results:
        if error:
            print(f"Skipping unavailable feed: {name}")
    available = sum(bool(items) for _, _, _, items, _ in results)
    if not available:
        raise SystemExit("No feeds returned usable entries. Timeline unchanged.")
    changed = update_events(doc, results, datetime.now(timezone.utc).date())
    print(f"{available}/{len(FEEDS)} feeds returned entries. {changed} reports added or updated.")
    if changed and not args.dry_run:
        EVENTS_PATH.write_text(json.dumps(doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
