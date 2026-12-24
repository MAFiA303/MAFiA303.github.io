import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest import mock

import narrate

DOC = {"events": [
    {"id": "shown", "date": "2025-01-20", "title": "Lab releases a model", "tldr": "It is open."},
    {"id": "hidden", "date": "2026-12-24", "title": "Minor", "tldr": "Small.", "highlight": False},
]}


class NarrateTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)

    def update(self, doc=DOC, ok=True):
        def record(text, path):
            if ok:
                path.write_bytes(b"x")
            return ok
        with mock.patch.object(narrate, "record", side_effect=record) as calls:
            result = narrate.update(doc, self.folder)
        return result, calls.call_count, json.loads((self.folder / "index.json").read_text())

    def test_records_shown_entries_once_and_again_when_the_text_changes(self):
        self.assertEqual(self.update()[0], (["shown", "intro"], []))
        self.assertEqual(self.update()[1], 0)
        changed = {"events": [{**DOC["events"][0], "tldr": "It is closed."}, DOC["events"][1]]}
        self.assertEqual(self.update(changed)[0], (["shown"], []))

    def test_a_failed_or_outdated_clip_is_not_offered(self):
        self.update()
        changed = {"events": [{**DOC["events"][0], "tldr": "It is closed."}, DOC["events"][1]]}
        result, _, index = self.update(changed, ok=False)
        self.assertEqual((result, list(index)), (([], ["shown"]), ["intro"]))
        (self.folder / "intro.mp3").unlink()
        self.assertEqual(self.update(ok=False)[2], {})

    def test_reads_title_then_summary_and_matches_the_page_header(self):
        texts = narrate.scripts(DOC)
        self.assertEqual(texts["shown"], "Lab releases a model. It is open.")
        self.assertIn("from January 2025 to December 2026.", texts["intro"])
        page = (narrate.ROOT / "blog" / "ai-timeline" / "index.html").read_text(encoding="utf-8")
        self.assertIn(texts["intro"].replace("January 2025", "${startMon}").replace("December 2026", "${endMon}"), page)

    def test_rejects_a_cut_off_recording(self):
        def run(command, **kwargs):
            Path(command[-1]).write_bytes(b"x" * size)
            return subprocess.CompletedProcess(command, 0)
        text, path = "a" * 150, self.folder / "a.mp3"
        for size, kept in ((60_000, True), (600, False), (900_000, False)):
            with mock.patch.object(narrate.subprocess, "run", run), mock.patch.object(narrate.time, "sleep"):
                self.assertEqual(narrate.record(text, path), kept)
            self.assertEqual([p.name for p in self.folder.iterdir()], ["a.mp3"])


if __name__ == "__main__":
    unittest.main()
