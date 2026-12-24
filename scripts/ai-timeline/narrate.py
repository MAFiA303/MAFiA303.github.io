"""Record shown timeline entries in the same natural voice as the original clips.

Needs the edge-tts command. The page offers Listen only for entries in audio/index.json,
which also holds a fingerprint of the text read, so a changed entry is recorded again.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import date
import hashlib
import json
import os
from pathlib import Path
import subprocess
import time

from collect_feeds import EVENTS_PATH, ROOT

VOICE = "en-US-AvaNeural"
AUDIO_DIR = ROOT / "blog" / "ai-timeline" / "audio"
BYTES_PER_SECOND = 6000  # edge-tts writes 48 kbit/s MP3.


def fingerprint(text):
    return hashlib.sha256(f"{VOICE}\n{text}".encode()).hexdigest()[:12]


def scripts(doc):
    """What to read for each clip: the title, then the summary."""
    texts = {e["id"]: f"{e['title'].rstrip('.')}. {e['tldr']}" for e in doc["events"] if e.get("highlight") is not False}
    first, last = (date.fromisoformat(f(e["date"] for e in doc["events"])).strftime("%B %Y") for f in (min, max))
    # The same sentence as the page header.
    texts["intro"] = (f"AI model releases, new tools, research and security milestones from {first} to {last}. "
                      "Choose All reports for broader coverage.")
    return texts


def plausible(size, text):
    """Reject empty, cut-off or runaway recordings: speech runs at about 15 characters a second."""
    return 7 <= len(text) / max(size / BYTES_PER_SECOND, 0.01) <= 26


def record(text, path):
    part = path.with_suffix(".part")
    try:
        for attempt in range(3):
            time.sleep(3 * attempt)
            try:
                done = subprocess.run(["edge-tts", "--voice", VOICE, f"--text={text}", "--write-media", str(part)],
                                      capture_output=True, timeout=90).returncode == 0
            except subprocess.TimeoutExpired:
                continue
            if done and part.exists() and plausible(part.stat().st_size, text):
                os.replace(part, path)
                return True
        return False
    finally:
        part.unlink(missing_ok=True)


def update(doc, folder=AUDIO_DIR):
    """Record what is new or changed. Returns (recorded, failed) clip names."""
    index_path = folder / "index.json"
    index = json.loads(index_path.read_text(encoding="utf-8")) if index_path.exists() else {}
    index = {name: mark for name, mark in index.items() if (folder / f"{name}.mp3").exists()}
    todo = {name: text for name, text in scripts(doc).items() if index.get(name) != fingerprint(text)}
    with ThreadPoolExecutor(max_workers=6) as pool:
        results = dict(zip(todo, pool.map(lambda name: record(todo[name], folder / f"{name}.mp3"), todo)))
    for name, ok in results.items():
        index.pop(name, None)  # Never offer a clip that no longer matches its entry.
        if ok:
            index[name] = fingerprint(todo[name])
    index_path.write_text(json.dumps(index, indent=0, sort_keys=True) + "\n", encoding="utf-8")
    return [n for n, ok in results.items() if ok], [n for n, ok in results.items() if not ok]


def git(*args, check=True):
    return subprocess.run(["git", "-C", str(ROOT), *args], check=check, capture_output=True, text=True)


def publish():
    """Record and push. Only audio files change, so this cannot clash with new entries."""
    recorded, failed = update(json.loads(EVENTS_PATH.read_text(encoding="utf-8")))
    print(f"Audio: {len(recorded)} recorded" + (f", {len(failed)} failed: {', '.join(failed[:5])}" if failed else ""))
    git("add", "--", str(AUDIO_DIR))
    if not git("diff", "--cached", "--quiet", check=False).returncode:
        return
    git("commit", "-m", f"Record audio for {len(recorded)} AI timeline entries")
    for _ in range(3):
        if git("push", "origin", "HEAD:master", check=False).returncode == 0:
            return
        git("pull", "--rebase", "origin", "master")
    raise RuntimeError("could not push the recordings")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--publish", action="store_true", help="Also commit and push the recordings")
    if parser.parse_args().publish:
        publish()
    else:
        done, missed = update(json.loads(EVENTS_PATH.read_text(encoding="utf-8")))
        print(f"{len(done)} recorded, {len(missed)} failed {missed}")
