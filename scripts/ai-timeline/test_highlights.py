"""Offline examples of what belongs on the front page of the timeline."""
from datetime import date
from unittest import TestCase

import collect_feeds as feeds
import publish_feeds as pub


DAY = date(2026, 12, 15)


def report(feed, title, summary="A report from the publisher about this development.", path="story"):
    _, base, category, region = next(row for row in feeds.FEEDS if row[0] == feed)
    host = pub.urlsplit(base).hostname
    item = {"url": f"https://{pub.ARTICLE_HOSTS.get(host, host)}/{path}",
            "title": title, "summary": summary, "published": DAY.isoformat()}
    return (feed, category, region, [item], None)


def event(*args):
    name, category, region, items, _ = report(*args)
    return pub.make_event(name, category, region, items[0], DAY)


class Highlights(TestCase):
    def test_routine_reports_remain_available_in_full_coverage(self):
        for source, title in [
            ("BleepingComputer", "Retailer discloses data breach affecting employee payroll"),
            ("arXiv cs.AI", "Evaluating mathematical reasoning in frontier models"),
            ("arXiv cs.LO (Logic / Lean 4)", "Auditing a Lean 4 formal proof of the Riemann hypothesis"),
            ("Interconnects (Nathan Lambert)", "Latest open artifacts (#32): New DeepSeek today!"),
            ("TechCrunch AI", "Startup raises $10M to build GPT-8 agents"),
            ("Simon Willison", "My thoughts on the GPT-8 launch"),
        ]:
            with self.subTest(title=title):
                story = event(source, title)
                self.assertIs(story["highlight"], False)
                self.assertLess(story["significance"], 3)

    def test_first_party_announcements_do_not_require_a_known_model_name(self):
        for source, title, description, lane in [
            ("OpenAI News", "Introducing GPT‑9.1", "Our new flagship model is available today.", "models"),
            ("Google DeepMind Blog", "Soundscape 7: a new era for musicians",
             "Our latest music model brings precise editing to generated songs.", "models"),
            ("Google Gemini", "Gemini Decision 2: A frontier decision model",
             "The API upgrade supports image, audio and text input.", "models"),
            ("NVIDIA Developer", "NVIDIA Nemotron 3.5 Decision Brings Fast Decisions to AI Agents",
             "A smaller model handles routing and tool selection.", "models"),
            ("Meta Newsroom", "Muse is now available in India", "Our personal AI agent is now available in India.", "models"),
            ("OpenAI News", "Meet Vertex", "Vertex lets ChatGPT operate your computer by voice.", "models"),
            ("Anthropic News", "Updating our AI R&D risk assessments", "The report assesses risks from automated AI research.", "math-rsi"),
            ("METR (Time Horizons)", "Measuring how AI agents conceal their actions",
             "We evaluated how agents complete side tasks.", "math-rsi"),
            ("Microsoft Security", "AI agents used in a global supply chain attack",
             "Investigators observed attacks across hundreds of organizations.", "security"),
        ]:
            with self.subTest(title=title):
                story = event(source, title, description)
                self.assertTrue(story and story["highlight"])
                self.assertEqual(story["category"], lane)

    def test_model_mentions_are_not_evidence_of_a_launch(self):
        for title in ["Why use Gemini 7 for wedding planning?", "GPT-9 could launch next week",
                      "Gemini 8 release rumors", "Analysts weigh in on GPT-7 launch"]:
            with self.subTest(title=title):
                story = event("TechCrunch AI", title)
                self.assertFalse(story and story["highlight"])

    def test_repeated_launch_coverage_keeps_primary_source_but_not_two_headlines(self):
        first = report("Google DeepMind Blog", "Lyria 4: Better music generation",
                       "Our new music model lets you edit individual sections of a song.", "lyria")
        second = report("Ars Technica AI", "Google announces Lyria 4 music AI", path="music")
        other = report("Google Gemini", "Introducing Gemini 4 Live", path="live")
        doc = {"events": []}
        pub.update_events(doc, [second, first, other], DAY)
        stories = [e for e in doc["events"] if e["highlight"]]
        self.assertEqual(len(stories), 2)
        primary = next(e for e in stories if "Lyria" in e["title"])
        self.assertEqual(primary["org"], first[0])
        self.assertEqual(len(primary["sources"]), 2)
        self.assertEqual(pub.update_events(doc, [first, second, other], DAY), 0)

    def test_deepseek_updates_keep_distinct_dates_and_fragments(self):
        html = b"""<h2>Date: 2026-12-15</h2><h3 id="flash-7">DeepSeek-V7 Flash Update</h3>
        <p>New model now available for web, app &amp; API.</p>
        <h2>Date: 2026-12-14</h2><h3 id="v7">DeepSeek-V7 Release</h3>
        <p>New model now available for web and app.</p>"""
        items = feeds.parse_deepseek_updates(html)
        self.assertEqual([row["published"] for row in items], ["2026-12-15", "2026-12-14"])
        self.assertNotEqual(*[pub.url_key(row["url"]) for row in items])
        self.assertIn("app & API", items[0]["summary"])

    def test_hugging_face_uses_the_article_instead_of_the_site_tagline(self):
        body = b"""<p>Website</p><p>Our long generic marketing tagline.</p>
        <div class="blog-content"><p>Qwen4-35B is out on Hugging Face.</p><p>It accepts text and images.</p></div>"""
        summary = feeds.article_excerpt(body)
        self.assertTrue(summary.startswith("Qwen4-35B is out"))
        self.assertTrue(event("Hugging Face Blog", "Welcome Qwen 4: on-device intelligence", summary)["highlight"])
        self.assertIsNone(event("Hugging Face Blog", "Welcome Qwen 4", ""))

    def test_correction_can_promote_and_demote(self):
        doc = {"events": []}
        for title, expected in [("GPT-8 may launch soon", False), ("OpenAI launches GPT-8", True),
                                ("GPT-8 launch delayed", False)]:
            pub.update_events(doc, [report("TechCrunch AI", title)], DAY)
            self.assertEqual(len(doc["events"]), 1)
            self.assertIs(doc["events"][0]["highlight"], expected)

    def test_late_primary_source_replaces_press_copy_and_keeps_shared_link(self):
        secondary = report("Ars Technica AI", "New Gemini agent rolling out", path="agent")
        primary = report("Google Gemini", "Meet the new Gemini agent", path="official")
        doc = {"events": []}
        pub.update_events(doc, [secondary], DAY)
        original_id = doc["events"][0]["id"]
        self.assertEqual(pub.update_events(doc, [primary], DAY), 1)
        self.assertEqual(len(doc["events"]), 1)
        merged = doc["events"][0]
        self.assertEqual(merged["id"], original_id)
        self.assertEqual(merged["org"], primary[0])
        self.assertEqual([s["label"] for s in merged["sources"]], [primary[0], secondary[0]])
        self.assertEqual(pub.update_events(doc, [secondary, primary], DAY), 0)

    def test_source_edits_never_overwrite_an_editorial_summary(self):
        primary = report("OpenAI News", "Introducing GPT-8")
        doc = {"events": []}
        pub.update_events(doc, [primary], DAY)
        doc["events"][0].update(edited=True, tldr="Edited after checking the primary source.")
        self.assertEqual(pub.update_events(doc, [primary], DAY), 0)

    def test_different_model_variants_are_distinct(self):
        doc = {"events": []}
        versions = [report("OpenAI News", f"Introducing GPT-8 {tier}", path=tier)
                    for tier in ("Mini", "Pro")]
        self.assertEqual(pub.update_events(doc, versions, DAY), 2)

    def test_mirrored_feeds_are_restricted_to_their_own_publisher(self):
        for source, domain in [("Mistral Releases", "mistral.ai"), ("Anthropic Research", "www.anthropic.com")]:
            self.assertTrue(pub.article_url(source, "https://" + domain + "/news/release"))
            self.assertIsNone(pub.article_url(source, "https://other.example/news/release"))
