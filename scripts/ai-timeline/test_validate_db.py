"""Offline checks for the timeline database before publication."""
from contextlib import redirect_stderr, redirect_stdout
from io import StringIO
import json
import unittest
from unittest.mock import patch

import validate_db


def story(**changes):
    return {
        "id": "feed-example", "date": "2026-12-15", "dateLabel": "Dec 15, 2026",
        "title": "Example model release", "shortTitle": "Example model",
        "category": "models", "region": "Global", "org": "Example Lab",
        "significance": 3, "tldr": "The lab published a model and its evaluation results.",
        "details": [], "sources": [{"label": "Example Lab", "url": "https://example.org/news"}],
        "automated": True, "verified": False, **changes,
    }


class ValidatorTests(unittest.TestCase):
    def check(self, *events):
        data = {"version": "1", "updated_at": "2026-12-15", "categories": {}, "events": events}
        out = StringIO()
        with patch.object(validate_db, "EVENTS_PATH") as path, redirect_stdout(out), redirect_stderr(out):
            path.read_text.return_value = json.dumps(data)
            status = validate_db.main()
        return status, out.getvalue()

    def test_summary_only_feed_entry_is_valid_without_warnings(self):
        status, log = self.check(story())
        self.assertEqual(status, 0, log)
        self.assertNotIn("WARN", log)

    def test_invalid_entries_block_publication(self):
        for changes in (
            {"date": "2026-02-29"}, {"title": "x" * 141}, {"shortTitle": "x"},
            {"org": "  "}, {"significance": True}, {"tldr": None},
            {"verified": True}, {"verified": 0}, {"automated": "true"}, {"highlight": 1}, {"edited": "yes"},
            {"details": [" "]}, {"details": "text"}, {"tags": [None]},
            {"sources": [{"url": "https://example.org"}]},
            {"sources": [{"label": "Feed", "url": "http://example.org"}]},
            {"sources": [{"label": "Feed", "url": "https:///missing-host"}]},
            {"automated": False, "verified": True, "details": []},
        ):
            with self.subTest(changes=changes):
                self.assertEqual(self.check(story(**changes))[0], 1)

    def test_newer_story_cannot_precede_older_one(self):
        self.assertEqual(self.check(story(), story(id="older", date="2026-12-14"))[0], 1)


if __name__ == "__main__":
    unittest.main()
