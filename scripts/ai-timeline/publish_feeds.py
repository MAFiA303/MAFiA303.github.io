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

FEED_URLS = {name: url for name, url, _, _ in FEEDS}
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
    host = ARTICLE_HOSTS.get(base.hostname, base.hostname)
    if url.scheme != "https" or url.netloc.lower() != host or not url.path.strip("/"):
        return None
    if host == "github.com" and not url.path.startswith(base.path.removesuffix(".atom") + "/"):
        return None
    return url.geturl()


def url_key(url):
    parts = urlsplit(url)
    params = [(k, v) for k, v in parse_qsl(parts.query)
              if not k.lower().startswith("utm_") and k not in {"fbclid", "gclid"}]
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
    return strip_html(unescape(text)).strip()


def short_title(title, lane):
    # Keep the topic visible on the chart even after a long newsletter prefix.
    topic = title
    if lane != "security" and len(title) > 28:
        for pattern, weight in HIGH_SIGNAL_PATTERNS:
            match = re.search(pattern, title, re.I)
            if weight >= 2 and match and match.end() > 28:
                topic = re.split(r"[?:!]|, ", title[match.start():], maxsplit=1)[0]
                break
    label = textwrap.shorten(topic, width=28, placeholder="…")
    return re.sub(r"\s+(?:and|a|the|of|for|in|to)…$", "…", label, flags=re.I)


def make_event(feed, category, region, item, today):
    day = publication_day(item["published"])
    url = article_url(feed, item["url"])
    if not url or not day or not today - timedelta(days=2) <= day <= today:
        return None
    title = clean(item["title"])
    summary = re.sub(r"^arXiv:\S+ Announce Type: .*? Abstract: ", "", clean(item["summary"]))
    summary = re.sub(r"\s*\[(?:\.\.\.|…)\]$", "", summary)
    # A passing mention in the body of an unrelated article isn't a milestone.
    score, lane, location = score_item(title, summary, category)
    if score < 3 or score_item(title, "", category)[0] < 3:
        return None
    if not norm_title(title) or len(title) < 4 or len(summary) < 20:
        return None

    title = textwrap.shorten(title, width=140, placeholder="…")
    short = short_title(title, lane)
    if len(short) < 2:
        return None
    # Prefer complete sentences in the excerpt, including when the feed was clipped.
    sentences = re.split(r'(?<=[.!?])\s+(?=[A-Z"])', summary)
    if 20 <= len(sentences[0]) <= 290:
        tldr = sentences[0]
        details = sentences[1:2] if len(sentences) > 1 and sentences[1].endswith((".", "!", "?")) else []
    else:
        tldr = textwrap.shorten(summary, width=280, placeholder="…")
        details = []
    if len(tldr) < 20:
        return None
    return {
        "id": "feed-" + hashlib.sha256(url.encode()).hexdigest()[:16],
        "date": day.isoformat(),
        "dateLabel": day.strftime("%b %d, %Y").replace(" 0", " "),
        "title": title, "shortTitle": short,
        "category": lane, "region": region if location == "Global" else location,
        "org": feed, "significance": score,
        "tldr": tldr, "details": details, "related": [],
        "sources": [{"label": feed, "url": url}],
        "automated": True, "verified": False,
    }


def update_events(doc, results, today):
    """Keep one new report per topic per run. Never replace curated milestones."""
    events = doc["events"]
    by_url = {url_key(s["url"]): ev for ev in events for s in ev["sources"]}
    titles = {norm_title(ev["title"]): ev for ev in events}
    latest = {}
    for ev in events:
        latest[ev["category"]] = max(latest.get(ev["category"], ""), ev["date"])

    candidates = []
    for feed, category, region, items, error in results:
        if error:
            continue
        for item in items[:15]:
            ev = make_event(feed, category, region, item, today)
            if ev:
                candidates.append(ev)

    changed = 0
    # Consider newest first, breaking ties by relevance then configured feed order.
    candidates.sort(key=lambda e: (e["date"], e["significance"]), reverse=True)
    added_lanes = set()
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
            if (not old.get("automated") or old.get("verified") or old["org"] != ev["org"]
                    or old["date"] != ev["date"] or titles.get(title, old) is not old):
                continue
            updates = {field: ev[field] for field in ("title", "shortTitle", "tldr", "details")}
            if all(old[k] == value for k, value in updates.items()):
                continue
            titles.pop(norm_title(old["title"]), None)
            old.update(updates)
            titles[title] = old
        else:
            lane = ev["category"]
            if title in titles or lane in added_lanes or ev["date"] <= latest.get(lane, ""):
                continue
            events.append(ev)
            by_url[key] = titles[title] = ev
            added_lanes.add(lane)
        changed += 1

    if changed:
        events.sort(key=lambda ev: ev["date"])
        doc["updated_at"] = today.isoformat()
    return changed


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
