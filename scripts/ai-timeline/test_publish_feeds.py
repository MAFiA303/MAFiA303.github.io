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
        self.assertIn("cron: '17 6,18 * * *'", workflow)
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

    def test_multiple_same_day_reports_in_one_category_survive_replay(self):
        rows = [entry(), entry(title="New GPT-5 release", url="https://openai.com/index/other"),
                entry(title="New Lean 4 formal proof", url="https://openai.com/index/proof", published="2026-12-14T09:00:00Z")]
        self.assertEqual(apply(self.doc, *rows), 3)
        self.assertEqual([e["category"] for e in self.doc["events"]], ["math-rsi", "models", "models"])
        saved = deepcopy(self.doc)
        self.assertEqual(apply(self.doc, *reversed(rows)), 0)
        self.assertEqual(self.doc, saved)

    def test_late_arrivals_use_publication_date_without_overwriting_curated_events(self):
        apply(self.doc, entry())
        curated = self.doc["events"][0]
        curated.pop("automated")
        curated["verified"] = True
        saved = deepcopy(curated)
        rows = [entry(title=f"GPT-6 benchmark {day}", url=f"https://openai.com/index/benchmark-{day}",
                      published=f"2026-12-{day}T07:30:00Z") for day in (15, 14, 13, 12)]
        self.assertEqual(apply(self.doc, *rows), 3)
        self.assertEqual([e["date"] for e in self.doc["events"]],
                         ["2026-12-13", "2026-12-14", "2026-12-15", "2026-12-15"])
        self.assertEqual(self.doc["events"][2], saved)
        self.assertEqual(apply(self.doc, *rows), 0)

    def test_duplicate_headlines_and_conflicting_corrections_are_skipped(self):
        duplicate = entry(title="New GPT-6 model RELEASE!", url="https://openai.com/index/other")
        self.assertEqual(apply(self.doc, entry(), duplicate), 1)
        other = entry(title="New GPT-5 release", url="https://openai.com/index/other")
        self.assertEqual(apply(self.doc, other), 1)
        self.assertEqual(apply(self.doc, duplicate), 0)
        self.assertEqual([e["title"] for e in self.doc["events"]], [entry()["title"], other["title"]])

    def test_lab_launch_or_research_can_have_an_unfamiliar_title(self):
        launch = entry(title="Meet Skydive", summary="Skydive adds a desktop capability to ChatGPT.")
        research = entry(title="Human oversight and superintelligence",
                         summary="The lab describes its position on recursive self-improvement.",
                         url="https://openai.com/index/research")
        self.assertEqual(apply(self.doc, launch, research), 2)
        self.assertEqual([ev["category"] for ev in self.doc["events"]], ["models", "math-rsi"])
        self.assertEqual(apply(self.doc, launch, research), 0)

    def test_lab_exception_excludes_noise_customer_stories_and_other_publishers(self):
        bad = [entry(title="Meet Skydive", summary=""),
               entry(title="Meet Skydive", summary="Join a webinar to learn more about ChatGPT."),
               entry(title="Meet the team"), entry(title="Introducing GPT-6", url="https://openai.com/business/customer-stories/example"),
               entry(title="Which insurance is best?", summary="An analysis of insurance for ChatGPT users.")]
        self.assertEqual(apply(self.doc, *bad), 0)
        analysis = entry(title="Introducing a notebook", summary="A note-taking app suggested by ChatGPT.",
                         url="https://simonwillison.net/2026/notebook/")
        self.assertEqual(publish_feeds.update_events(self.doc, [("Simon Willison", "models", "Global", [analysis], None)], TODAY), 0)

    def test_duplicate_links_cannot_undo_an_update(self):
        rows = [entry(), entry(url="https://openai.com/index/new-model?utm_source=other",
                               title="An older GPT-6 release headline")]
        self.assertEqual(apply(self.doc, *rows), 1)
        self.assertEqual(self.doc["events"][0]["title"], rows[0]["title"])
        self.assertEqual(apply(self.doc, *rows), 0)

    def test_late_story_after_first_fifteen_feed_items_is_not_lost(self):
        old = [entry(published="2026-12-01") for _ in range(15)]
        rows = old + [entry(title="Claude Opus 12 launches", published="2026-12-14")]
        self.assertEqual(apply(self.doc, *rows), 1)
        self.assertEqual(self.doc["events"][0]["date"], "2026-12-14")
        self.assertEqual(apply(self.doc, *rows), 0)

    def test_source_specific_signals_do_not_admit_all_papers_or_mentions(self):
        cases = [
            ("arXiv cs.AI", "Formal theorem proving for language models", "math-rsi"),
            ("arXiv cs.AI", "Teaching a language model to write recipes", None),
            ("arXiv cs.AI", "GPT-9 as a cookbook editor", None),
            ("Epoch AI", "How benchmarking changes frontier AI progress", "math-rsi"),
            ("Epoch AI", "Measuring global compute capacity", "math-rsi"),
            ("TechCrunch AI", "Labs share new results on AI safety", "math-rsi"),
            ("TechCrunch AI", "Study of AI-powered cyberattacks", "security"),
            ("The Verge AI", "A lab publishes a new model system card", "models"),
            ("Microsoft Research", "Small model edits and AI safety", "math-rsi"),
            ("OpenAI News", "AI predicts new materials for batteries", "math-rsi"),
            ("Hugging Face Blog", "Lab releases an open-weight language model", "models"),
            ("Ars Technica AI", "A new Gemini agent begins rolling out", "models"),
            ("The Verge AI", "How often does Apple’s CEO use AI?", None),
            ("Hugging Face Blog", "Weekly developer diary", None),
            ("BleepingComputer", "Police announce a ransomware takedown", "security"),
            ("The Hacker News", "Researchers disclose two new zero-days", "security"),
            ("The Hacker News", "Weekly recap: zero-days and more", None),
        ]
        feeds = {name: (url, cat, region) for name, url, cat, region in collect_feeds.FEEDS}
        for name, headline, expected in cases:
            with self.subTest(headline=headline):
                url, cat, region = feeds[name]
                host = publish_feeds.urlsplit(url).hostname
                host = publish_feeds.ARTICLE_HOSTS.get(host, host)
                item = entry(title=headline, url=f"https://{host}/news/article")
                event = publish_feeds.make_event(name, cat, region, item, TODAY)
                self.assertEqual(event and event["category"], expected)

    def test_wordpress_attribution_is_not_a_second_sentence(self):
        item = entry(summary="The lab released its benchmark today. The post Model news appeared first on AI News.")
        self.assertEqual(apply(self.doc, item), 1)
        self.assertEqual(self.doc["events"][0]["details"], [])

    def test_security_region_does_not_come_from_the_reported_actor(self):
        for title, region in [("US Government servers hit by ransomware", "US"),
                              ("Data breach at an online retailer", "Global")]:
            row = entry(title=title, summary="A Chinese-speaking group reportedly claimed responsibility.",
                        url="https://www.securityweek.com/story/")
            event = publish_feeds.make_event("SecurityWeek", "security", "Global", row, TODAY)
            self.assertEqual(event["region"], region)

    def test_software_release_is_distinct_from_agent_research(self):
        row = entry(title="New coding tool for evolving agents",
                    summary="We introduce a new open-source coding agent for developers.",
                    url="https://sakana.ai/launch/")
        event = publish_feeds.make_event("Sakana AI", "math-rsi", "Asia", row, TODAY)
        self.assertEqual(event["category"], "models")

    def test_clipped_and_structured_abstracts_have_readable_excerpts(self):
        row = entry(summary="Background and Objectives. We evaluated new systems for writing proofs.")
        apply(self.doc, row)
        self.assertEqual(self.doc["events"][0]["tldr"], "We evaluated new systems for writing proofs.")
        row = entry(summary=("A newly introduced method for evaluating formal proofs " * 6)[:320])
        apply(self.doc, row)
        self.assertTrue(self.doc["events"][0]["tldr"].endswith("…"))

    def test_same_day_incident_combines_sources_but_keeps_distinct_stories(self):
        first = entry(title="Example ransomware gang disrupted", url="https://www.bleepingcomputer.com/news/example")
        second = entry(title="Police take down Example ransomware", url="https://thehackernews.com/example")
        other = entry(title="Police take down Another ransomware", url="https://thehackernews.com/other")
        earlier = entry(title="Example ransomware gang dismantled", url="https://thehackernews.com/early",
                        published="2026-12-14")
        feeds = [("BleepingComputer", "security", "Global", [first], None),
                 ("The Hacker News", "security", "Global", [second, other, earlier], None)]
        self.assertEqual(publish_feeds.update_events(self.doc, feeds, TODAY), 3)
        self.assertEqual(len(self.doc["events"]), 3)
        incident = self.doc["events"][1]
        self.assertEqual([s["url"] for s in incident["sources"]], [first["url"], second["url"]])
        saved = deepcopy(self.doc)
        self.assertEqual(publish_feeds.update_events(self.doc, feeds[::-1], TODAY), 0)
        self.assertEqual(self.doc, saved)
        first["summary"] = "The publisher issued a corrected report on this incident."
        self.assertEqual(publish_feeds.update_events(self.doc, feeds, TODAY), 1)
        self.assertEqual(incident["tldr"], first["summary"])
        self.assertEqual(len(incident["sources"]), 2)

    def test_clean_feed_markup_before_clipping_long_summaries(self):
        xml = b"""<rss xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel><item>
          <title>New GPT-8 release</title><link>https://openai.com/index/example</link>
          <content:encoded><![CDATA[<style>""" + b".box{}" * 90 + b"""</style><script>unused()</script>
          <p>The published report compares the results.</p>]]></content:encoded>
          <pubDate>2026-12-14</pubDate></item></channel></rss>"""
        self.assertEqual(apply(self.doc, *collect_feeds.parse_feed(xml)), 1)
        self.assertEqual(self.doc["events"][0]["tldr"], "The published report compares the results.")

    def test_label_is_about_the_subject(self):
        apply(self.doc, entry(title="Research briefing (#3): Lean 4 hardware proofs and verification costs"))
        self.assertEqual(self.doc["events"][0]["shortTitle"], "Lean 4 hardware proofs…")


if __name__ == "__main__":
    unittest.main()
