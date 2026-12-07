#!/usr/bin/env python3
"""
Zero-cost primary-source AI & Security feed collector for mafium.com AI Timeline.

Polls official RSS/Atom feeds (labs, arXiv math/crypto/AI, CISA/security news,
open-weight model releases), scores significance to prevent plot clutter,
deduplicates against events.json + candidates.json, and writes ONLY high-signal
candidates (score >= 3) to blog/ai-timeline/data/candidates.json for review.
"""
import argparse
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import re
import urllib.request
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = ROOT / "blog" / "ai-timeline" / "data"
EVENTS_PATH = DATA_DIR / "events.json"
CANDIDATES_PATH = DATA_DIR / "candidates.json"

FEEDS = [
    # Official AI Labs & Research
    ("OpenAI News", "https://openai.com/news/rss.xml", "us-models", "US"),
    ("Google DeepMind Blog", "https://blog.google/technology/google-deepmind/rss/", "us-models", "US"),
    ("Hugging Face Blog", "https://huggingface.co/blog/feed.xml", "math-rsi", "Global"),
    # Formal Math, RSI & Cryptanalysis preprints (arXiv)
    ("arXiv cs.CR (Crypto/Security)", "https://rss.arxiv.org/rss/cs.CR", "security", "Global"),
    ("arXiv cs.AI", "https://rss.arxiv.org/rss/cs.AI", "math-rsi", "Global"),
    # Security & Gov Advisories
    ("CISA Advisories", "https://www.cisa.gov/cybersecurity-advisories/all.xml", "security", "US"),
    ("The Hacker News", "https://feeds.feedburner.com/TheHackersNews", "security", "Global"),
    # Open-Weight Chinese & Global Releases (GitHub Atom feeds)
    ("DeepSeek Releases", "https://github.com/deepseek-ai/DeepSeek-V3/releases.atom", "cn-models", "China"),
    ("Qwen Releases", "https://github.com/QwenLM/Qwen3/releases.atom", "cn-models", "China"),
]

HIGH_SIGNAL_PATTERNS = [
    (r"\b(gpt-[567]|claude\s*[456]|gemini\s*[345]|grok\s*[45]|llama\s*[45]|deepseek|qwen\s*[34]|kimi\s*k[234]|glm-[456])\b", 2),
    (r"\b(lean\s*4|formal\s*proof|theorem\s*prov|recursive\s*self[- ]improv|alphaevolve|alphaproof|riemann|navier[- ]stokes|yang[- ]mills|erdos|erdős|vp\s*vs\s*vnp|millennium\s*prize|imo\s*gold|lattice|post[- ]quantum|ml-kem|cnsa)\b", 2),
    (r"\b(sandbox\s*escape|autonomous\s*(hack|cyber|attack)|zero[- ]day|supply[- ]chain|heist|nsa\s*advisory|fincen|bank|payment|breach|openclaw|litellm|artex|hugging\s*face)\b", 2),
    (r"\b(release|unveil|launch|disclos|advisory|breakthrough|paper|benchmark)\b", 1),
]

NOISE_PATTERNS = re.compile(
    r"\b(webinar|podcast|hiring|careers|partnership\s+with\s+retail|coupon|deal\s+alert|sponsor)\b",
    re.IGNORECASE,
)


def strip_html(text: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", text or "")).strip()


def norm_title(title: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", title.lower()).strip()


def score_item(title: str, summary: str, default_cat: str) -> tuple[int, str, str]:
    blob = f"{title} {summary}"
    if NOISE_PATTERNS.search(blob):
        return 0, default_cat, "Global"

    score = 1
    for pat, weight in HIGH_SIGNAL_PATTERNS:
        if re.search(pat, blob, re.IGNORECASE):
            score += weight

    cat = default_cat
    if re.search(r"\b(breach|hack|exploit|sandbox\s*escape|nsa|cisa|advisory|post[- ]quantum|ransomware|zero[- ]day)\b", blob, re.IGNORECASE):
        cat = "security"
    elif re.search(r"\b(lean\s*4|theorem|self[- ]improv|rsi|alphaevolve|math|physics|proof)\b", blob, re.IGNORECASE):
        cat = "math-rsi"
    elif re.search(r"\b(deepseek|qwen|kimi|moonshot|zhipu|bytedance|alibaba|minimax)\b", blob, re.IGNORECASE):
        cat = "cn-models"

    region = "Global"
    if re.search(r"\b(australia|apra|rba|sydney)\b", blob, re.IGNORECASE):
        region = "Australia"
    elif re.search(r"\b(europe|eu\b|european|uk\b|ncsc|france|germany|spain|bsi)\b", blob, re.IGNORECASE):
        region = "Europe"
    elif cat == "cn-models" or re.search(r"\b(china|chinese|beijing|hangzhou)\b", blob, re.IGNORECASE):
        region = "China"
    elif re.search(r"\b(openai|anthropic|google|meta|xai|nsa|cisa|nist|us\s*gov)\b", blob, re.IGNORECASE):
        region = "US"

    return min(5, score), cat, region


def parse_feed(xml_bytes: bytes) -> list[dict]:
    items = []
    root = ET.fromstring(xml_bytes)
    # RSS 2.0
    for item in root.findall(".//item"):
        title = strip_html(item.findtext("title") or "")
        link = (item.findtext("link") or "").strip()
        desc = strip_html(item.findtext("description") or "")
        pub = (item.findtext("pubDate") or "").strip()
        if title and link:
            items.append({"title": title, "url": link, "summary": desc[:320], "published": pub})
    # Atom
    ns = {"a": "http://www.w3.org/2005/Atom"}
    for entry in root.findall(".//a:entry", ns):
        title = strip_html(entry.findtext("a:title", default="", namespaces=ns))
        link_el = entry.find("a:link", ns)
        link = (link_el.attrib.get("href", "") if link_el is not None else "").strip()
        desc = strip_html(entry.findtext("a:summary", default="", namespaces=ns) or entry.findtext("a:content", default="", namespaces=ns))
        pub = (entry.findtext("a:updated", default="", namespaces=ns) or entry.findtext("a:published", default="", namespaces=ns)).strip()
        if title and link:
            items.append({"title": title, "url": link, "summary": desc[:320], "published": pub})
    return items


def fetch_url(url: str) -> bytes | None:
    req = urllib.request.Request(url, headers={"User-Agent": "mafium-ai-timeline-collector/1.0 (+https://mafium.com/blog/ai-timeline/)"})
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            return resp.read()
    except Exception as exc:
        print(f"SKIP {url}: {exc}")
        return None


def main() -> int:
    ap = argparse.ArgumentParser(description="Poll primary AI/security feeds and stage high-signal candidates.")
    ap.add_argument("--dry-run", action="store_true", help="Fetch and score feeds without modifying candidates.json")
    args = ap.parse_args()

    events_doc = json.loads(EVENTS_PATH.read_text(encoding="utf-8"))
    cand_doc = json.loads(CANDIDATES_PATH.read_text(encoding="utf-8")) if CANDIDATES_PATH.exists() else {"candidates": []}

    seen_urls = {s["url"] for ev in events_doc.get("events", []) for s in ev.get("sources", [])}
    seen_titles = {norm_title(ev["title"]) for ev in events_doc.get("events", [])}
    for c in cand_doc.get("candidates", []):
        seen_urls.add(c.get("url", ""))
        seen_titles.add(norm_title(c.get("title", "")))

    added = 0
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    for feed_name, feed_url, default_cat, default_reg in FEEDS:
        raw = fetch_url(feed_url)
        if not raw:
            continue
        try:
            entries = parse_feed(raw)
        except Exception as exc:
            print(f"PARSE ERROR {feed_name}: {exc}")
            continue

        for entry in entries[:20]:
            url = entry["url"]
            nt = norm_title(entry["title"])
            if url in seen_urls or nt in seen_titles:
                continue
            score, cat, region = score_item(entry["title"], entry["summary"], default_cat)
            if score < 3:
                continue
            cid = "cand-" + hashlib.sha1(url.encode("utf-8")).hexdigest()[:10]
            cand_doc.setdefault("candidates", []).insert(0, {
                "id": cid,
                "discovered_at": today,
                "published_raw": entry["published"],
                "source_feed": feed_name,
                "title": entry["title"],
                "url": url,
                "suggested_category": cat,
                "suggested_region": region if region != "Global" else default_reg,
                "suggested_significance": score,
                "summary": entry["summary"][:260],
                "status": "pending_review",
            })
            seen_urls.add(url)
            seen_titles.add(nt)
            added += 1

    # Cap staging inbox to latest 60 candidates so file stays lightweight
    cand_doc["updated_at"] = today
    cand_doc["candidates"] = cand_doc.get("candidates", [])[:60]
    if args.dry_run:
        print(f"Dry run complete: {added} new high-signal candidates found (would queue {len(cand_doc['candidates'])}).")
        return 0
    CANDIDATES_PATH.write_text(json.dumps(cand_doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Collector finished: {added} new high-signal candidates added (total queued: {len(cand_doc['candidates'])}).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
