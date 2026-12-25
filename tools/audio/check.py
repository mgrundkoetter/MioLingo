# /// script
# requires-python = ">=3.10,<3.14"
# dependencies = ["faster-whisper", "numpy"]
# ///
"""Transcribes sentence clips and lists those that do not match their text.

Pass clip ids or prefixes to check only a part: audio:check -- al-bar
"""

import json
import re
import subprocess
import sys
import unicodedata
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy
from faster_whisper import WhisperModel

ROOT = Path(__file__).resolve().parents[2]


def plain(text: str) -> str:
    text = unicodedata.normalize("NFD", text.lower())
    return re.sub(r"[^a-z0-9]", "", text)


def decode(path: Path) -> numpy.ndarray:
    raw = subprocess.check_output(
        ["ffmpeg", "-loglevel", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"])
    return numpy.frombuffer(raw, numpy.float32)


clips = json.loads((ROOT / "content/audio.json").read_text())
wanted = tuple(sys.argv[1:])
ids = [i for i in clips if " " in clips[i]["text"] and (not wanted or i.startswith(wanted))]
whisper = WhisperModel("small", compute_type="int8", cpu_threads=2, num_workers=4)


def transcribe(clip_id: str) -> str:
    segments, _ = whisper.transcribe(decode(ROOT / f"public/audio/{clip_id}.mp3"), language="it")
    return " ".join(s.text.strip() for s in segments)


with ThreadPoolExecutor(4) as pool:
    heard = dict(zip(ids, pool.map(transcribe, ids)))

odd = [i for i in ids if plain(heard[i]) != plain(clips[i]["text"])]
for i in odd:
    print(f"{i}: {clips[i]['text']!r} gehört als {heard[i]!r}")
print(f"{len(ids) - len(odd)} von {len(ids)} eindeutig")
