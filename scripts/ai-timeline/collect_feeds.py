#!/usr/bin/env python3
"""
Zero-cost primary-source AI, Formal Math & Security daily feed collector for mafium.com AI Timeline.

Shared feed parsing and scoring for publish_feeds.py. Running this file directly
still creates an optional local candidate list for manual curation.
"""
import argparse
import concurrent.futures
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
import hashlib
from html import unescape
from html.parser import HTMLParser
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
    # 1. Official Frontier AI Labs & Forecasting Evals
    ("OpenAI News", "https://openai.com/news/rss.xml", "models", "US"),
    ("Google DeepMind Blog", "https://blog.google/technology/google-deepmind/rss/", "models", "US"),
    ("Anthropic News", "https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_anthropic_news.xml", "models", "US"),
    ("Anthropic Research", "https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_anthropic_research.xml", "math-rsi", "US"),
    ("Hugging Face Blog", "https://huggingface.co/blog/feed.xml", "models", "Global"),
    ("Sakana AI", "https://sakana.ai/feed.xml", "math-rsi", "Asia"),
    ("Epoch AI", "https://epoch.ai/atom.xml", "math-rsi", "Global"),
    ("METR (Time Horizons)", "https://metr.org/blog/rss.xml", "math-rsi", "Global"),
    ("Google AI", "https://blog.google/technology/ai/rss/", "models", "US"),
    ("Google Gemini", "https://blog.google/products-and-platforms/products/gemini/rss/", "models", "US"),
    ("Gemini Models", "https://blog.google/innovation-and-ai/models-and-research/gemini-models/rss/", "models", "US"),
    ("Meta Newsroom", "https://about.fb.com/feed/", "models", "US"),
    ("NVIDIA Developer", "https://developer.nvidia.com/blog/feed/", "models", "US"),
    ("NVIDIA AI", "https://blogs.nvidia.com/blog/category/generative-ai/feed/", "models", "US"),
    ("Microsoft Research", "https://www.microsoft.com/en-us/research/feed/", "math-rsi", "US"),
    ("MIT News AI", "https://news.mit.edu/rss/topic/artificial-intelligence2", "math-rsi", "US"),
    ("MIT News Mathematics", "https://news.mit.edu/rss/topic/mathematics", "math-rsi", "US"),
    # 2. Formal Math, Proof Assistants & Hard Science
    ("Terence Tao Blog", "https://terrytao.wordpress.com/feed/", "math-rsi", "Global"),
    ("arXiv cs.LO (Logic / Lean 4)", "https://rss.arxiv.org/rss/cs.LO", "math-rsi", "Global"),
    ("arXiv math.LO", "https://rss.arxiv.org/rss/math.LO", "math-rsi", "Global"),
    ("arXiv cs.AI", "https://rss.arxiv.org/rss/cs.AI", "math-rsi", "Global"),
    ("arXiv cs.CR (Crypto/Security)", "https://rss.arxiv.org/rss/cs.CR", "security", "Global"),
    ("Quanta Magazine", "https://www.quantamagazine.org/feed/", "math-rsi", "Global"),
    ("Lean 4 Releases", "https://github.com/leanprover/lean4/releases.atom", "math-rsi", "Global"),
    # 3. High-Signal AI Analysts & Open-Weight Trackers (zero Reddit noise)
    ("Simon Willison", "https://simonwillison.net/atom/everything/", "models", "Global"),
    ("Import AI (Jack Clark)", "https://importai.substack.com/feed", "math-rsi", "Global"),
    ("Interconnects (Nathan Lambert)", "https://www.interconnects.ai/feed", "models", "Global"),
    ("Ahead of AI (Sebastian Raschka)", "https://magazine.sebastianraschka.com/feed", "models", "Global"),
    ("Zvi Mowshowitz", "https://thezvi.substack.com/feed", "models", "Global"),
    ("TechCrunch AI", "https://techcrunch.com/category/artificial-intelligence/feed/", "models", "Global"),
    ("The Verge AI", "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", "models", "Global"),
    ("Ars Technica AI", "https://arstechnica.com/ai/feed/", "models", "Global"),
    # 4. Model release notes and official announcements
    ("vLLM Releases (Day-0 Global Models)", "https://github.com/vllm-project/vllm/releases.atom", "models", "Global"),
    ("DeepSeek Releases", "https://api-docs.deepseek.com/updates/", "models", "China"),
    ("Mistral Releases", "https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_mistral.xml", "models", "Europe"),
    # 5. Tier-1 Cybersecurity, Zero-Days & Threat Intelligence
    ("CISA Advisories", "https://www.cisa.gov/cybersecurity-advisories/all.xml", "security", "US"),
    ("Google Project Zero", "https://googleprojectzero.blogspot.com/feeds/posts/default", "security", "Global"),
    ("Mandiant / Google Threat Intel", "https://cloudblog.withgoogle.com/topics/threat-intelligence/rss/", "security", "Global"),
    ("Krebs on Security", "https://krebsonsecurity.com/feed/", "security", "Global"),
    ("BleepingComputer", "https://www.bleepingcomputer.com/feed/", "security", "Global"),
    ("The Record (Recorded Future)", "https://therecord.media/feed", "security", "Global"),
    ("The Hacker News", "https://feeds.feedburner.com/TheHackersNews", "security", "Global"),
    ("Schneier on Security", "https://www.schneier.com/feed/atom/", "security", "Global"),
    ("Trail of Bits", "https://blog.trailofbits.com/index.xml", "security", "Global"),
    ("Microsoft Security", "https://www.microsoft.com/en-us/security/blog/feed/", "security", "US"),
    ("SecurityWeek", "https://www.securityweek.com/feed/", "security", "Global"),
]

HIGH_SIGNAL_PATTERNS = [
    (r"\b(gpt[- ]?\d+|claude(?:\s+(?:opus|sonnet|haiku|mythos))?\s*\d+|"
     r"(?:gemini|grok|llama|qwen|jais)[- ]?\d+|deepseek|kimi\s*k\d+|glm-\d+|minimax\s*m\d+|"
     r"seed\s*[123]|mimo-v\d+|mistral\s*large|apertus|falcon[- ]?h?1?|k2[- ]think|fanar|allam|"
     r"humain|sarvam|bharatgen|gigachat|yandexgpt|exaone|command\s*a)\b", 2),
    (r"\b(lean\s*4|formal\s*proofs?|theorem\s*prov(?:er|ers|ing)|recursive\s*self[- ]improvement|"
     r"alphaevolve|alphaproof|riemann|navier[- ]stokes|yang[- ]mills|erdos|erdős|ramsey|"
     r"prime\s*number\s*theorem|vp\s*vs\s*vnp|millennium\s*prize|imo\s*20\d\d|putnam|"
     r"frontiermath|time\s*horizon|metr|lattice|post[- ]quantum|ml-kem|cnsa)\b", 2),
    (r"\b(sandbox\s*escape|autonomous\s*(hack|cyber|attack)|(?:zero|0)[- ]days?|supply[- ]chain|"
     r"npm\s*worm|shai-hulud|react2shell|heist|nsa\s*advisory|fincen|bank|payment|breach(?:es)?|"
     r"openclaw|litellm|artex|cvss\s*10|rce)\b", 2),
    (r"\b(releases?|unveils?|launch(?:es)?|discloses?|advisory|breakthrough|open[- ]weights?|benchmarks?|huawei\s*ascend|sovereign\s*ai)\b", 1),
]

NOISE_PATTERNS = re.compile(
    r"\b(webinars?|podcasts?|hiring|careers|partnership\s+with\s+retail|coupon|deal\s+alert|sponsored|sponsor|merch|office\s+hours|weekly recap)\b",
    re.IGNORECASE,
)


def strip_html(text: str) -> str:
    text = re.sub(r"<(style|script)\b[^>]*>.*?</\1\s*>", " ", text or "", flags=re.I | re.S)
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", text)).strip()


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
    if re.search(r"\b(breach(?:es)?|hack|exploit|sandbox\s*escape|nsa|cisa|advisory|post[- ]quantum|ransomware|(?:zero|0)[- ]days?|worm|rce|heist|cve-20\d\d)\b", blob, re.IGNORECASE):
        cat = "security"
    elif re.search(r"\b(lean\s*4|theorem|self[- ]improv|rsi|alphaevolve|alphaproof|formal\s*proof|riemann|ramsey|erdos|erdős|imo\s*202|putnam|metr|time\s*horizon|fusion|protein|materials)\b", blob, re.IGNORECASE):
        cat = "math-rsi"
    elif re.search(r"\b(gpt-|claude|gemini|grok|llama|deepseek|qwen|kimi|glm-|minimax|seed\s*[123]|mimo|mistral|apertus|falcon|jais|k2-think|fanar|allam|humain|sarvam|bharatgen|gigachat|yandexgpt|exaone|command\s*a)\b", blob, re.IGNORECASE):
        cat = "models"

    region = "Global"
    if re.search(r"\b(uae|abu\s*dhabi|dubai|tii|mbzuai|g42|jais|k2-think|falcon|qatar|qcri|fanar|saudi|riyadh|sdaia|allam|humain|gcc|gulf)\b", blob, re.IGNORECASE):
        region = "Gulf"
    elif re.search(r"\b(india|bengaluru|sarvam|bharatgen|indiaai|iit\s*bombay)\b", blob, re.IGNORECASE):
        region = "India"
    elif re.search(r"\b(russia|sber|gigachat|yandex|yandexgpt|moscow)\b", blob, re.IGNORECASE):
        region = "Russia"
    elif re.search(r"\b(korea|exaone|naver|sk\s*telecom|japan|sakana|singapore|sea-lion)\b", blob, re.IGNORECASE):
        region = "Asia"
    elif re.search(r"\b(canada|cohere|toronto|montreal)\b", blob, re.IGNORECASE):
        region = "Canada"
    elif re.search(r"\b(europe|eu\b|european|uk\b|ncsc|france|mistral|germany|swiss|switzerland|apertus|eth\s*zurich|epfl)\b", blob, re.IGNORECASE):
        region = "Europe"
    elif re.search(r"\b(china|chinese|beijing|hangzhou|deepseek|qwen|kimi|moonshot|zhipu|glm-|bytedance|alibaba|minimax|xiaomi|huawei\s*ascend|baidu|tencent)\b", blob, re.IGNORECASE):
        region = "China"
    elif re.search(r"\b(openai|anthropic|google|deepmind|meta|xai|nsa|cisa|nist|us\s*gov)\b", blob, re.IGNORECASE):
        region = "US"

    return min(5, score), cat, region


def parse_feed(xml_bytes: bytes) -> list[dict]:
    items = []
    root = ET.fromstring(xml_bytes)
    for item in root.findall(".//item"):
        title = strip_html(item.findtext("title") or "")
        link = (item.findtext("link") or "").strip()
        desc = strip_html(item.findtext("description") or item.findtext("{http://purl.org/rss/1.0/modules/content/}encoded") or "")
        pub = (item.findtext("pubDate") or item.findtext("{http://purl.org/dc/elements/1.1/}date") or "").strip()
        if title and link:
            items.append({"title": title, "url": link, "summary": desc[:320], "published": pub})
    ns = {"a": "http://www.w3.org/2005/Atom"}
    for entry in root.findall(".//a:entry", ns):
        title = strip_html(entry.findtext("a:title", default="", namespaces=ns))
        link_el = next((link for link in entry.findall("a:link", ns)
                        if link.get("rel", "alternate") == "alternate"), None)
        link = (link_el.attrib.get("href", "") if link_el is not None else "").strip()
        desc = strip_html(entry.findtext("a:summary", default="", namespaces=ns) or entry.findtext("a:content", default="", namespaces=ns))
        pub = (entry.findtext("a:published", default="", namespaces=ns) or entry.findtext("a:updated", default="", namespaces=ns)).strip()
        if title and link:
            items.append({"title": title, "url": link, "summary": desc[:320], "published": pub})
    return items


def parse_deepseek_updates(raw):
    """The lab publishes releases as dated sections of one changelog."""
    rows = []
    date = None
    for part in re.split(r'(?=<h[23]\b)', raw.decode("utf-8")):
        if part.startswith("<h2"):
            stamp = re.search(r'Date:\s*(\d{4}-\d{2}-\d{2})', part.split("</h2>", 1)[0])
            date = stamp[1] if stamp else None
            continue
        heading = re.match(r'<h3\b[^>]*\bid="([a-z0-9-]+)"[^>]*>(.*?)</h3>', part, re.S)
        paragraph = re.search(r'<p\b[^>]*>(.*?)</p>', part, re.S)
        if date and heading and paragraph:
            rows.append({"published": date,
                         "url": "https://api-docs.deepseek.com/updates/#" + heading[1],
                         "title": unescape(strip_html(heading[2])).strip("\u200b "),
                         "summary": unescape(strip_html(paragraph[1]))[:320]})
    return rows


class BlogText(HTMLParser):
    """Read opening paragraphs only inside a blog post, excluding navigation and comments."""
    def __init__(self):
        super().__init__()
        self.root = None
        self.depth = 0
        self.paragraph = None
        self.paragraphs = []

    def handle_starttag(self, tag, attrs):
        if self.root is None and "blog-content" in dict(attrs).get("class", "").split():
            self.root = tag
        if tag == self.root:
            self.depth += 1
        if self.depth and tag == "p":
            self.paragraph = []

    def handle_data(self, text):
        if self.paragraph is not None:
            self.paragraph.append(text)

    def handle_endtag(self, tag):
        if tag == self.root:
            self.depth -= 1
            if not self.depth:
                self.root = ""
        if tag == "p" and self.paragraph is not None:
            text = " ".join("".join(self.paragraph).split())
            if len(text) >= 20:
                self.paragraphs.append(text)
            self.paragraph = None


def article_excerpt(raw):
    parser = BlogText()
    parser.feed(raw.decode("utf-8"))
    return " ".join(parser.paragraphs[:2])[:320]


def read_source(url, limit=16 * 1024 * 1024):
    req = urllib.request.Request(url, headers={"User-Agent": "mafium-ai-timeline-collector/2.0 (+https://mafium.com/blog/ai-timeline/)"})
    with urllib.request.urlopen(req, timeout=14) as resp:
        raw = resp.read(limit + 1)
        if len(raw) > limit:
            raise ValueError("response exceeds size limit")
        return raw


def add_blog_excerpts(entries, today):
    # Hugging Face's RSS carries titles and dates only. Never follow arbitrary article URLs.
    remaining = 12
    for item in entries:
        if not remaining:
            break
        if item["summary"] or not re.fullmatch(r"https://huggingface\.co/blog/[A-Za-z0-9_/-]+", item["url"]):
            continue
        try:
            day = parsedate_to_datetime(item["published"]).astimezone(timezone.utc).date()
            if today - timedelta(days=2) <= day <= today:
                remaining -= 1
                item["summary"] = article_excerpt(read_source(item["url"], 2 * 1024 * 1024))
        except (OSError, ValueError, TypeError, OverflowError):
            continue


def fetch_feed(feed_tuple):
    feed_name, feed_url, default_cat, default_reg = feed_tuple
    try:
        raw = read_source(feed_url)
        entries = parse_deepseek_updates(raw) if feed_name == "DeepSeek Releases" else parse_feed(raw)
        if feed_name == "Hugging Face Blog":
            add_blog_excerpts(entries, datetime.now(timezone.utc).date())
        return (feed_name, default_cat, default_reg, entries, None)
    except Exception as exc:
        return (feed_name, default_cat, default_reg, [], str(exc))


def main() -> int:
    ap = argparse.ArgumentParser(description="Poll primary AI, math & security feeds daily and stage high-signal candidates.")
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
    failed = 0
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
        results = list(ex.map(fetch_feed, FEEDS))

    for feed_name, default_cat, default_reg, entries, err in results:
        if err:
            failed += 1
            print(f"SKIP {feed_name}: {err}")
            continue
        for entry in entries[:15]:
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

    cand_doc["updated_at"] = today
    cand_doc["feed_count"] = len(FEEDS)
    cand_doc["candidates"] = cand_doc.get("candidates", [])[:80]
    if args.dry_run:
        print(f"Dry run complete: {len(FEEDS) - failed}/{len(FEEDS)} feeds OK | {added} new high-signal candidates found.")
        return 0
    CANDIDATES_PATH.write_text(json.dumps(cand_doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Daily collector finished: {len(FEEDS) - failed}/{len(FEEDS)} feeds OK | {added} new candidates added (total queued: {len(cand_doc['candidates'])}).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
