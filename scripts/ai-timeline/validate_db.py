#!/usr/bin/env python3
"""
Strict validator & anti-clutter auditor for blog/ai-timeline/data/events.json.
Runs locally and inside GitHub Actions CI before any timeline update lands.
"""
from collections import Counter
from datetime import date as calendar_date
import json
from pathlib import Path
import re
import sys
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[2]
EVENTS_PATH = ROOT / "blog" / "ai-timeline" / "data" / "events.json"

VALID_CATEGORIES = {"math-rsi", "models", "security"}
VALID_REGIONS = {"US", "China", "Gulf", "Europe", "India", "Russia", "Asia", "Canada", "Global"}
ID_RE = re.compile(r"^[a-z0-9-]+$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def valid_date(value) -> bool:
    if not isinstance(value, str) or not DATE_RE.fullmatch(value):
        return False
    try:
        calendar_date.fromisoformat(value)
        return True
    except ValueError:
        return False


def nonblank(value) -> bool:
    return isinstance(value, str) and bool(value.strip())


def valid_source(url, automated: bool) -> bool:
    if not nonblank(url) or re.search(r"[\s\\\x00-\x1f\x7f]", url):
        return False
    try:
        parsed = urlsplit(url)
        schemes = {"https"} if automated else {"https", "http"}
        return (parsed.scheme in schemes and bool(parsed.hostname)
                and parsed.username is None and parsed.port != 0)
    except ValueError:
        return False


def main() -> int:
    data = json.loads(EVENTS_PATH.read_text(encoding="utf-8"))
    errors: list[str] = []
    warnings: list[str] = []

    if not isinstance(data, dict):
        print("ERROR: expected a database object", file=sys.stderr)
        return 1
    if not nonblank(data.get("version")) or not valid_date(data.get("updated_at")):
        errors.append("expected a version and ISO updated_at date")
    categories = data.get("categories")
    if not isinstance(categories, dict) or any(
        not isinstance(meta, dict) or not all(nonblank(meta.get(key)) for key in ("label", "short", "colorToken", "description"))
        for meta in categories.values()
    ):
        errors.append("invalid category metadata")

    events = data.get("events")
    if not isinstance(events, list) or not events:
        errors.append("events must be a non-empty array")
        events = []

    ids = set()
    related_ids = []
    by_month_t5 = Counter()
    by_cat = Counter()
    by_reg = Counter()
    prev_date = ""

    for i, ev in enumerate(events):
        if not isinstance(ev, dict):
            errors.append(f"events[{i}]: expected an event object")
            continue
        prefix = f"events[{i}] ({ev.get('id', '?')})"
        eid = ev.get("id", "")
        if not isinstance(eid, str) or not ID_RE.fullmatch(eid):
            errors.append(f"{prefix}: invalid id")
        elif eid in ids:
            errors.append(f"{prefix}: duplicate id")
        else:
            ids.add(eid)

        date = ev.get("date", "")
        if not valid_date(date):
            errors.append(f"{prefix}: invalid ISO date '{date}'")
        elif prev_date and date < prev_date:
            errors.append(f"{prefix}: date {date} is earlier than previous {prev_date} (unsorted)")
        else:
            prev_date = date

        cat = ev.get("category")
        if not isinstance(cat, str) or cat not in VALID_CATEGORIES:
            errors.append(f"{prefix}: invalid category '{cat}'")
        else:
            by_cat[cat] += 1

        reg = ev.get("region")
        if not isinstance(reg, str) or reg not in VALID_REGIONS:
            errors.append(f"{prefix}: invalid region '{reg}'")
        else:
            by_reg[reg] += 1

        sig = ev.get("significance")
        if type(sig) is not int or not (1 <= sig <= 5):
            errors.append(f"{prefix}: significance must be integer 1..5")
        elif sig == 5 and isinstance(date, str):
            by_month_t5[date[:7]] += 1

        automated = ev.get("automated", False)
        verified = ev.get("verified")
        if not isinstance(automated, bool) or not isinstance(verified, bool):
            errors.append(f"{prefix}: automated and verified must be booleans")
        elif automated and verified:
            errors.append(f"{prefix}: automated entries cannot be marked verified")
        elif not automated and not verified:
            warnings.append(f"{prefix}: verified=false")

        for flag in ("highlight", "edited"):
            if flag in ev and not isinstance(ev[flag], bool):
                errors.append(f"{prefix}: {flag} must be a boolean")

        for key, low, high in (("title", 4, 140), ("shortTitle", 2, 28), ("tldr", 20, 290)):
            text = ev.get(key)
            if not nonblank(text) or not (low <= len(text.strip()) and len(text) <= high):
                errors.append(f"{prefix}: {key} must be {low}..{high} characters")
        if not nonblank(ev.get("org")):
            errors.append(f"{prefix}: org is required")
        for key in ("dateLabel", "country", "internalLink"):
            if key in ev and not nonblank(ev[key]):
                errors.append(f"{prefix}: {key} must be a non-empty string")

        for key in ("details", "related", "tags"):
            values = ev.get(key, [] if key != "details" else None)
            if not isinstance(values, list) or not all(nonblank(value) for value in values):
                errors.append(f"{prefix}: {key} must be an array of non-empty strings")
            elif key == "details" and not automated and not values:
                errors.append(f"{prefix}: curated entries require details")
            elif key == "related":
                related_ids.extend((prefix, rel) for rel in values)

        sources = ev.get("sources", [])
        if not isinstance(sources, list) or not sources:
            errors.append(f"{prefix}: at least one source required")
        else:
            for s in sources:
                if not isinstance(s, dict) or not nonblank(s.get("label")):
                    errors.append(f"{prefix}: source label is required")
                elif not valid_source(s.get("url"), automated):
                    errors.append(f"{prefix}: invalid source URL")

    # Verify causal related[] links point to real event IDs
    for prefix, rel in related_ids:
        if rel not in ids:
            errors.append(f"{prefix}: related id '{rel}' does not exist")

    # Anti-clutter density check
    for month, count in sorted(by_month_t5.items()):
        if count > 8:
            warnings.append(f"Density warning: {month} has {count} Tier-5 landmarks (>8 may crowd plot)")

    print(f"Validated {len(events)} events | Categories: {dict(by_cat)} | Regions: {dict(by_reg)}")
    for w in warnings:
        print(f"WARN: {w}")
    if errors:
        for e in errors:
            print(f"ERROR: {e}", file=sys.stderr)
        return 1
    print("OK: events.json passed all schema & anti-clutter checks.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
