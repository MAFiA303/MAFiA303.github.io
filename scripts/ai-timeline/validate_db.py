#!/usr/bin/env python3
"""
Strict validator & anti-clutter auditor for blog/ai-timeline/data/events.json.
Runs locally and inside GitHub Actions CI before any timeline update lands.
"""
from collections import Counter
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[2]
EVENTS_PATH = ROOT / "blog" / "ai-timeline" / "data" / "events.json"

VALID_CATEGORIES = {"math-rsi", "models", "security"}
VALID_REGIONS = {"US", "China", "Gulf", "Europe", "India", "Russia", "Asia", "Canada", "Global"}
ID_RE = re.compile(r"^[a-z0-9-]+$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def main() -> int:
    data = json.loads(EVENTS_PATH.read_text(encoding="utf-8"))
    errors: list[str] = []
    warnings: list[str] = []

    events = data.get("events", [])
    if not isinstance(events, list) or not events:
        errors.append("events must be a non-empty array")

    ids = set()
    by_month_t5 = Counter()
    by_cat = Counter()
    by_reg = Counter()
    prev_date = ""

    for i, ev in enumerate(events):
        prefix = f"events[{i}] ({ev.get('id', '?')})"
        eid = ev.get("id", "")
        if not ID_RE.match(eid):
            errors.append(f"{prefix}: invalid id")
        elif eid in ids:
            errors.append(f"{prefix}: duplicate id")
        ids.add(eid)

        date = ev.get("date", "")
        if not DATE_RE.match(date):
            errors.append(f"{prefix}: invalid ISO date '{date}'")
        elif prev_date and date < prev_date:
            warnings.append(f"{prefix}: date {date} is earlier than previous {prev_date} (unsorted)")
        prev_date = date

        cat = ev.get("category")
        if cat not in VALID_CATEGORIES:
            errors.append(f"{prefix}: invalid category '{cat}'")
        else:
            by_cat[cat] += 1

        reg = ev.get("region")
        if reg not in VALID_REGIONS:
            errors.append(f"{prefix}: invalid region '{reg}'")
        else:
            by_reg[reg] += 1

        sig = ev.get("significance")
        if not isinstance(sig, int) or not (1 <= sig <= 5):
            errors.append(f"{prefix}: significance must be integer 1..5")
        elif sig == 5:
            by_month_t5[date[:7]] += 1

        tldr = ev.get("tldr", "")
        if not (20 <= len(tldr) <= 290):
            errors.append(f"{prefix}: tldr length {len(tldr)} outside 20..290 chars (keep crisp)")

        if len(ev.get("shortTitle", "")) > 28:
            errors.append(f"{prefix}: shortTitle exceeds 28 chars ('{ev.get('shortTitle')}')")

        sources = ev.get("sources", [])
        if not isinstance(sources, list) or not sources:
            errors.append(f"{prefix}: at least one source required")
        else:
            for s in sources:
                url = s.get("url", "")
                if not url.startswith(("https://", "http://")):
                    errors.append(f"{prefix}: invalid source url '{url}'")

        if not ev.get("verified"):
            warnings.append(f"{prefix}: verified=false")

    # Verify causal related[] links point to real event IDs
    for ev in events:
        for rel in ev.get("related", []):
            if rel not in ids:
                errors.append(f"events ({ev['id']}): related id '{rel}' does not exist")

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
