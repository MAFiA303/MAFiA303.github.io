"""Offline tests for the daily AI editor. Nothing here uses the network or agy."""
from copy import deepcopy
from datetime import date
import json
import subprocess
import unittest
from unittest import mock

import ai_editor

TODAY = date(2026, 12, 24)
PAGE = "The lab released 222 papers on December 22. " * 20


def event(**changes):
    return {
        "id": "feed-aaaa", "date": "2026-12-20", "dateLabel": "Dec 20, 2026", "title": "Raw headline from a feed",
        "shortTitle": "Raw headline", "category": "models", "region": "US", "org": "Example", "significance": 2,
        "highlight": False, "tldr": "A short summary from the feed.", "details": [], "related": [],
        "sources": [{"label": "Example", "url": "https://example.com/raw"}], "automated": True, "verified": False, **changes,
    }


def proposal(**changes):
    return {
        "date": "2026-12-22", "org": "Example", "title": "Lab releases 222 papers", "shortTitle": "222 Papers",
        "category": "math-rsi", "region": "US", "significance": 4, "tldr": "The lab released 222 papers.",
        "details": ["The papers have not been reviewed."], "sources": [{"label": "Example", "url": "https://example.com/papers"}],
        **changes,
    }


class EditorTests(unittest.TestCase):
    def setUp(self):
        self.doc = {"updated_at": "2026-12-23", "events": [
            event(id="curated", date="2026-12-10", title="A curated entry", automated=False, verified=True,
                  sources=[{"label": "Example", "url": "https://example.com/curated"}]),
            event(),
        ]}

    def check(self, page=PAGE, days=ai_editor.LONG_WINDOW, **answer):
        pages = {s["url"]: page for kind in ("add", "promote") for i in answer.get(kind, []) for s in i["sources"]}
        return ai_editor.check_proposals(self.doc, {"add": [], "promote": [], "hide": [], **answer}, TODAY, pages, days)

    def test_adds_a_supported_story_once(self):
        items, notes = self.check(add=[proposal(), proposal()])
        self.assertEqual((len(items), len(notes)), (1, 1))
        self.assertEqual(ai_editor.apply_items(self.doc, items, TODAY), (1, 0))
        self.assertEqual(ai_editor.apply_items(self.doc, items, TODAY), (0, 0))
        new = self.doc["events"][-1]
        self.assertTrue(new["automated"] and new["edited"] and new["highlight"])
        self.assertFalse(new["verified"])
        self.assertEqual(self.doc["updated_at"], "2026-12-24")

    def test_rejects_bad_additions(self):
        bad = [
            proposal(date="2026-12-25"), proposal(date="2026-12-01"), proposal(date="soon"),
            proposal(shortTitle="A label that is far too long to fit"), proposal(category="funding"),
            proposal(title="See <b>this</b> story"), proposal(details=[]), proposal(sources=[]),
            proposal(sources=[{"label": "Home", "url": "https://example.com/"}]),
            proposal(significance=9),
            proposal(sources=[{"label": "Plain", "url": "http://example.com/papers"}]),
            proposal(sources=[{"label": "Index", "url": "https://example.com/docs/llms.txt"}]),
            proposal(sources=[{"label": "Search", "url": "https://news.google.com/rss/articles/abc"}]),
            proposal(sources=[{"label": "Known", "url": "https://example.com/curated"}]),
            proposal(title="A curated entry"),
        ]
        for item in bad:
            with self.subTest(item=item):
                self.assertEqual(self.check(add=[item])[0], [])
        self.assertEqual(self.check(page="", add=[proposal()])[0], [])

    def test_a_shared_general_link_does_not_block_a_new_story(self):
        links = [{"label": "Known", "url": "https://example.com/curated"}, {"label": "New", "url": "https://example.com/papers"}]
        items, _ = self.check(add=[proposal(sources=links)])
        self.assertEqual([s["label"] for s in items[0]["sources"]], ["New"])

    def test_limits_additions_per_run(self):
        many = [proposal(title=f"Story {n} from the lab", sources=[{"label": "E", "url": f"https://example.com/{n}"}]) for n in range(20)]
        for days, limit in ((ai_editor.SHORT_WINDOW, ai_editor.MAX_ADD), (ai_editor.LONG_WINDOW, 2 * ai_editor.MAX_ADD)):
            self.assertEqual(len(self.check(add=many, days=days)[0]), limit)

    def test_curated_and_edited_entries_cannot_change(self):
        self.doc["events"].append(event(id="done", date="2026-12-21", edited=True, highlight=True))
        before = deepcopy(self.doc)
        items, _ = self.check(promote=[proposal(id="curated"), proposal(id="done", title="Other title")],
                              hide=[{"id": "curated", "reason": ""}, {"id": "done", "reason": ""}, {"id": "missing", "reason": ""}])
        self.assertEqual(items, [])
        forced = [{"kind": "hide", "id": "curated", "title": ""}, {**proposal(id="done"), "kind": "promote"}]
        self.assertEqual(ai_editor.apply_items(self.doc, forced, TODAY), (0, 0))
        self.assertEqual(self.doc, before)

    def test_promotes_and_hides_open_entries(self):
        self.doc["events"].append(event(id="feed-bbbb", date="2026-12-21", title="Minor", highlight=True, significance=3,
                                        sources=[{"label": "E", "url": "https://example.com/minor"}]))
        items, _ = self.check(promote=[proposal(id="feed-aaaa")], hide=[{"id": "feed-bbbb", "reason": "minor"}])
        self.assertEqual(ai_editor.apply_items(self.doc, items, TODAY), (0, 2))
        promoted, hidden = self.doc["events"][1:]
        self.assertEqual((promoted["date"], promoted["highlight"], promoted["significance"]), ("2026-12-20", True, 4))
        self.assertEqual(len(promoted["sources"]), 2)
        self.assertEqual((hidden["title"], hidden["highlight"]), ("Minor", False))

    def test_landmarks_are_limited_per_month(self):
        self.doc["events"] += [event(id=f"big-{n}", date="2026-12-21", significance=5) for n in range(ai_editor.MAX_LANDMARKS)]
        items, _ = self.check(add=[proposal(significance=5)])
        ai_editor.apply_items(self.doc, items, TODAY)
        self.assertEqual(next(e for e in self.doc["events"] if e["title"] == "Lab releases 222 papers")["significance"], 4)

    def test_reviewer_must_approve_each_entry(self):
        items, _ = self.check(add=[proposal()], hide=[])
        for reviews, kept in (([], 0), ([{"item": 0, "publish": False, "reason": "no"}], 0), ([{"item": 0, "publish": True, "reason": "ok"}], 1)):
            with mock.patch.object(ai_editor, "ask", return_value={"reviews": reviews}) as ask:
                self.assertEqual(len(ai_editor.review(self.doc, items, TODAY)[0]), kept)

    def test_reviewer_can_correct_wording_but_not_break_the_rules(self):
        items, _ = self.check(add=[proposal()])
        for change, title in (({"title": "Lab says it released 222 papers"}, "Lab says it released 222 papers"),
                              ({"title": "Lab releases 950 papers"}, None), ({"title": "x" * 141}, None), ({"details": ["<b>Not allowed here</b>"]}, None)):
            with mock.patch.object(ai_editor, "ask", return_value={"reviews": [{"item": 0, "publish": True, "reason": "", **change}]}):
                kept, _ = ai_editor.review(self.doc, items, TODAY)
            self.assertEqual([i["title"] for i in kept], [title] if title else [])

    def test_a_wrong_figure_is_fixed_or_never_published(self):
        items, _ = self.check(add=[proposal(tldr="The lab released 950 papers.")])
        ok = {"item": 0, "publish": True, "reason": ""}
        fixed = {**ok, "tldr": "The lab released 222 papers."}
        for answers, kept, asked in (([fixed], 1, 1), ([ok, fixed], 1, 2), ([ok, ok], 0, 2), ([ok, {**ok, "publish": False}], 0, 2)):
            with mock.patch.object(ai_editor, "ask", side_effect=[{"reviews": [r]} for r in answers]) as ask:
                result, notes = ai_editor.review(self.doc, items, TODAY)
            self.assertIn("Must be corrected: figures not found in its sources (950)", ask.call_args_list[0].args[0])
            self.assertEqual((len(result), ask.call_count, len(notes)), (kept, asked, 1 - kept))
            self.assertTrue(all("950" not in i["tldr"] for i in result))

    def test_agy_is_locked_down_and_falls_back(self):
        def run(command, **kwargs):
            calls.append(command)
            good = len(calls) == 2
            result = {"status": "SUCCESS", **({"structured_output": {"reviews": []}} if good else {})}
            return subprocess.CompletedProcess(command, 0, json.dumps({"event": "result", "result": result}) + "\n", "")

        calls = []
        with mock.patch.object(ai_editor.subprocess, "run", run), mock.patch.object(ai_editor, "MODELS", ["a", "b"]), mock.patch.object(ai_editor, "models_used", []) as used, mock.patch.object(ai_editor, "remaining", return_value={}), mock.patch("builtins.print"):
            self.assertEqual(ai_editor.ask("hi", ai_editor.REVIEW_SCHEMA, 1, "Step 3"), {"reviews": []})
        self.assertEqual(used, ["b"])  # Only the model that did the work is named.
        for command in calls:
            self.assertNotIn("--dangerously-skip-permissions", command)
            rules = json.loads(command[command.index("--settings") + 1])["permissions"]
            self.assertEqual(rules["allow"], [])
            for action in ("command(*)", "read_file(*)", "write_file(*)", "read_url(*)", "mcp(*)"):
                self.assertIn(action, rules["deny"])

    def test_keeps_a_reserve_of_each_allowance(self):
        with (mock.patch.object(ai_editor, "remaining", return_value={"gemini": 0.05, "other": 0.09}),
              mock.patch.object(ai_editor.subprocess, "run") as run, mock.patch("builtins.print")):
            with self.assertRaises(SystemExit):
                ai_editor.ask("hi", ai_editor.REVIEW_SCHEMA, 1, "Step 3")
        run.assert_not_called()

    def test_finds_the_article_behind_a_headline(self):
        def item(title, url, day="22"):
            return {"title": title, "url": f"http://www.bing.com/news/apiclick.aspx?url={url}&c=1", "published": f"Tue, {day} Dec 2026 10:00:00 GMT", "summary": ""}

        results = [item("Other story", "https%3a%2f%2fa.example%2fother"), item("Lab posts 222 papers at once", "https%3a%2f%2fb.example%2fpapers"),
                   item("Lab posts 222 papers at once", "https%3a%2f%2fwww.msn.com%2fcopy"), item("Old", "https%3a%2f%2fc.example%2fold", "01")]
        with mock.patch.object(ai_editor, "fetch", return_value=("", b"")), mock.patch.object(ai_editor, "parse_feed", return_value=results):
            exact = {"headline": "Papers", "coverage": ["2026-12-22 | Lab posts 222 papers at once - Example News"]}
            self.assertEqual(ai_editor.find_articles(exact, TODAY), ["https://b.example/papers"])
            self.assertEqual(ai_editor.find_articles({"headline": "Papers", "coverage": []}, TODAY), ["https://a.example/other", "https://b.example/papers"])

    def test_window_grows_after_an_outage(self):
        for last, today, days in (("2026-12-23", TODAY, 5), ("2026-12-27", date(2026, 12, 28), 14),
                                  ("2026-12-14", TODAY, 14), ("2026-11-01", TODAY, 21), ("", TODAY, 14)):
            self.assertEqual(ai_editor.window_days({"last_run": last and last + "T05:40:00+00:00"}, today), days)

    def test_links_cannot_reach_a_private_network(self):
        for address, allowed in (("127.0.0.1", False), ("10.0.0.5", False), ("100.64.0.1", False), ("93.184.215.14", True)):
            with mock.patch.object(ai_editor.socket, "getaddrinfo", return_value=[(2, 1, 6, "", (address, 443))]):
                self.assertEqual(ai_editor.public_https("https://example.com/a"), allowed)
        self.assertFalse(ai_editor.public_https("http://example.com/a"))

    def test_prompts_fill_in(self):
        with mock.patch.object(ai_editor, "ask", return_value={"reviews": []}) as ask:
            ai_editor.review(self.doc, self.check(add=[proposal()])[0], TODAY)
        self.assertIn("Lab releases 222 papers", ask.call_args.args[0])
        text = (ai_editor.HERE / "scout_prompt.md").read_text(encoding="utf-8")
        ai_editor.Template(text).substitute(today="", since="", max_add=1, max_change=1, timeline="", leads="")

    def test_writer_sees_only_pages_that_opened(self):
        picks = {"add": [{"headline": "Opened", "date": "2026-12-22", "why": "", "urls": ["https://example.com/a", "https://example.com/b"]},
                         {"headline": "Not opened", "date": "2026-12-22", "why": "", "urls": ["https://example.com/c"]}],
                 "promote": [{"id": "feed-aaaa", "why": "", "urls": []}, {"id": "curated", "why": "", "urls": []}]}
        with mock.patch.object(ai_editor, "ask", return_value={"add": [], "promote": []}) as ask, mock.patch("builtins.print"):
            _, pages = ai_editor.write_entries(self.doc, picks, TODAY, read=lambda url: ("https://news.example.com/real", PAGE) if url.endswith("/a") else (url, ""), find=lambda pick, today: [])
        prompt = ask.call_args.args[0]
        self.assertIn("Page https://news.example.com/real", prompt)  # The address after redirects.
        self.assertIn("rewrite of feed-aaaa", prompt)
        for absent in ("https://example.com/a", "https://example.com/b", "Not opened", "rewrite of curated"):
            self.assertNotIn(absent, prompt)
        self.assertEqual(sum(map(bool, pages.values())), 1)


if __name__ == "__main__":
    unittest.main()
