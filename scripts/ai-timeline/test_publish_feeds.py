"""Offline regression tests for the daily timeline publisher."""
from copy import deepcopy
from datetime import date
import unittest

import collect_feeds
import publish_feeds

TODAY = date(2026, 12, 15)


def entry(**changes):
    return {
        "title": "New GPT-6 model release",
        "url": "https://openai.com/index/new-model/",
        "published": "Tue, 15 Dec 2026 08:15:00 +0000",
        "summary": "The lab published new benchmark results for this model.",
        **changes,
    }


def apply(doc, *entries, today=TODAY):
    feeds = [("OpenAI News", "models", "US", entries, None)]
    return publish_feeds.update_events(doc, feeds, today)


class DailyPublisherTests(unittest.TestCase):
    def setUp(self):
        self.doc = {"updated_at": "2026-12-11", "events": []}

    def test_scheduled_job_publishes_live_file_without_review(self):
        workflow = (collect_feeds.ROOT / ".github/workflows/ai-timeline-collector.yml").read_text()
        self.assertIn("publish_feeds.py", workflow)
        self.assertNotIn("gh pr", workflow)
        self.assertNotIn("pull-requests: write", workflow)
        self.assertNotIn("push -f", workflow)
        self.assertIn("git add -- blog/ai-timeline/data/events.json", workflow)
        self.assertLess(workflow.index("publish_feeds.py"), workflow.rindex("validate_db.py"))
        self.assertLess(workflow.rindex("validate_db.py"), workflow.index("git push"))
        self.assertIn("/pages/builds", workflow)

    def test_repeat_is_noop_and_corrections_keep_id(self):
        self.assertEqual(apply(self.doc, entry()), 1)
        saved = deepcopy(self.doc)
        self.assertTrue(saved["events"][0]["automated"])
        self.assertFalse(saved["events"][0]["verified"])
        self.assertEqual(saved["events"][0]["dateLabel"], "Dec 15, 2026")
        self.assertEqual(apply(self.doc, entry(), today=date(2026, 12, 16)), 0)
        self.assertEqual(self.doc, saved)
        correction = entry(summary="The lab has published a revised set of model benchmarks.")
        self.assertEqual(apply(self.doc, correction), 1)
        self.assertEqual(len(self.doc["events"]), 1)
        self.assertEqual(self.doc["events"][0]["id"], saved["events"][0]["id"])
        self.assertEqual(self.doc["events"][0]["tldr"], correction["summary"])

    def test_protect_curated_events_and_deduplicate(self):
        apply(self.doc, entry())
        event = self.doc["events"][0]
        event.pop("automated")
        event["verified"] = True
        saved = deepcopy(self.doc)
        apply(self.doc, entry(title="New GPT-6 headline", url="https://openai.com/index/new-model?utm_source=rss#jump"),
              entry(url="https://openai.com/index/elsewhere"))
        self.assertEqual(self.doc, saved)

    def test_invalid_stale_unsafe_and_off_topic_are_skipped(self):
        bad = [entry(published=stamp) for stamp in ("", "invalid", "2026-02-30", "2026-12-16", "2025-01-01")]
        bad += [entry(url=url) for url in ("javascript:alert(1)", "https://openai.com.evil.test/a",
                                          "https://bad@openai.com/a", "https://[invalid", "http://openai.com/index/old")]
        bad += [entry(title="Weekly webinar on GPT-6"), entry(summary=""),
                entry(title="A new kitchen shelf", summary="A release that was suggested by GPT-6.")]
        self.assertEqual(apply(self.doc, *bad), 0)
        self.assertEqual(self.doc, {"updated_at": "2026-12-11", "events": []})

    def test_published_date_and_article_link_win_over_atom_metadata(self):
        feed = b"""<feed xmlns="http://www.w3.org/2005/Atom"><entry>
            <title>GPT-6 release</title><link rel="self" href="https://openai.com/feed"/>
            <link rel="alternate" href="https://openai.com/post"/>
            <published>2026-12-15T00:30:00+03:00</published><updated>2026-12-15T03:00:00Z</updated>
            <summary>A report of the latest benchmark for this model.</summary>
            </entry></feed>"""
        apply(self.doc, *collect_feeds.parse_feed(feed))
        event = self.doc["events"][0]
        self.assertEqual(event["date"], "2026-12-14")
        self.assertEqual(event["sources"][0]["url"], "https://openai.com/post")

    def test_multiple_lanes_keep_order_and_bound_growth_on_replay(self):
        rows = [entry(), entry(title="New GPT-5 release", url="https://openai.com/index/other"),
                entry(title="New Lean 4 formal proof", url="https://openai.com/index/proof", published="2026-12-14T09:00:00Z")]
        self.assertEqual(apply(self.doc, *rows), 2)
        self.assertEqual([e["category"] for e in self.doc["events"]], ["math-rsi", "models"])
        self.assertEqual(apply(self.doc, *reversed(rows)), 0)

    def test_duplicate_links_cannot_undo_an_update(self):
        rows = [entry(), entry(url="https://openai.com/index/new-model?utm_source=other",
                               title="An older GPT-6 release headline")]
        self.assertEqual(apply(self.doc, *rows), 1)
        self.assertEqual(self.doc["events"][0]["title"], rows[0]["title"])
        self.assertEqual(apply(self.doc, *rows), 0)

    def test_label_is_about_the_subject(self):
        apply(self.doc, entry(title="Research briefing (#3): Lean 4 hardware proofs and verification costs"))
        self.assertEqual(self.doc["events"][0]["shortTitle"], "Lean 4 hardware proofs…")


if __name__ == "__main__":
    unittest.main()
