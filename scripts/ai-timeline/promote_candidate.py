#!/usr/bin/env python3
"""
Promote a reviewed candidate from candidates.json into events.json (keeping
chronological sort and running schema validation automatically).

Usage:
  python scripts/ai-timeline/promote_candidate.py <cand-id> --id <slug> --date YYYY-MM-DD --short "Short Label" --org "Org" --sig 4
"""
import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = ROOT / "blog" / "ai-timeline" / "data"
EVENTS_PATH = DATA_DIR / "events.json"
CANDIDATES_PATH = DATA_DIR / "candidates.json"


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("candidate_id")
    p.add_argument("--id", required=True, dest="slug")
    p.add_argument("--date", required=True)
    p.add_argument("--short", required=True, dest="short_title")
    p.add_argument("--org", required=True)
    p.add_argument("--sig", type=int, default=4)
    p.add_argument("--category", default=None)
    p.add_argument("--region", default=None)
    p.add_argument("--country", default=None)
    p.add_argument("--tldr", default=None)
    args = p.parse_args()

    cand_doc = json.loads(CANDIDATES_PATH.read_text(encoding="utf-8"))
    events_doc = json.loads(EVENTS_PATH.read_text(encoding="utf-8"))

    cand = next((c for c in cand_doc.get("candidates", []) if c["id"] == args.candidate_id), None)
    if not cand:
        print(f"Candidate '{args.candidate_id}' not found.", file=sys.stderr)
        return 1

    dt = datetime.strptime(args.date, "%Y-%m-%d")
    date_label = dt.strftime("%b %d, %Y").replace(" 0", " ")
    tldr = (args.tldr or cand.get("summary") or cand["title"])[:280]

    new_event = {
        "id": args.slug,
        "date": args.date,
        "dateLabel": date_label,
        "title": cand["title"][:135],
        "shortTitle": args.short_title[:28],
        "category": args.category or cand["suggested_category"],
        "region": args.region or cand["suggested_region"],
        **({"country": args.country} if args.country else {}),
        "org": args.org,
        "significance": args.sig,
        "tldr": tldr,
        "details": [cand.get("summary") or tldr],
        "related": [],
        "tags": [cand["suggested_category"]],
        "sources": [{"label": cand.get("source_feed", "Primary Source"), "url": cand["url"]}],
        "verified": True,
    }

    events_doc["events"].append(new_event)
    events_doc["events"].sort(key=lambda e: (e["date"], e["id"]))
    events_doc["updated_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    EVENTS_PATH.write_text(json.dumps(events_doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    cand_doc["candidates"] = [c for c in cand_doc["candidates"] if c["id"] != args.candidate_id]
    CANDIDATES_PATH.write_text(json.dumps(cand_doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    rc = subprocess.call([sys.executable, str(ROOT / "scripts" / "ai-timeline" / "validate_db.py")])
    print(f"Promoted {args.candidate_id} -> {args.slug} (validator exit={rc})")
    return rc


if __name__ == "__main__":
    raise SystemExit(main())
