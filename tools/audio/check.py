# /// script
# requires-python = ">=3.10,<3.14"
# dependencies = ["mlx-whisper", "numpy"]
# ///
"""Transcribes clips and lists those that do not match their text.

Needs a Mac with Apple Silicon. Pass id prefixes to check only a part.
"""

import json
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

import mlx_whisper
import numpy

ROOT = Path(__file__).resolve().parents[2]
MODEL = "mlx-community/whisper-large-v3-turbo"
NUMBERS = "due tre quattro cinque sei sette otto nove dieci".split()


def plain(text: str) -> str:
    """Ignores accents, the silent h and whether numbers are spelled out."""
    text = unicodedata.normalize("NFD", text.lower())
    for value, word in enumerate(NUMBERS, start=2):
        text = re.sub(rf"\b{value}\b", word, text)
    return re.sub(r"[^a-gi-z0-9]", "", text)


def transcribe(clip_id: str) -> str:
    raw = subprocess.check_output(
        ["ffmpeg", "-loglevel", "error", "-i", ROOT / f"public/audio/{clip_id}.mp3",
         "-af", "adelay=300,apad=pad_dur=0.3", "-f", "f32le", "-ac", "1", "-ar", "16000", "-"])
    audio = numpy.frombuffer(raw, numpy.float32).copy()
    return mlx_whisper.transcribe(audio, path_or_hf_repo=MODEL, language="it", temperature=0.0)["text"].strip()


clips = json.loads((ROOT / "content/audio.json").read_text())
wanted = tuple(sys.argv[1:]) or ("",)
ids = [i for i in clips if i.startswith(wanted)]
odd = []
for i in ids:
    heard = transcribe(i)
    if plain(heard) != plain(clips[i]["text"]):
        odd.append(i)
        print(f"{i}: {clips[i]['text']!r} gehört als {heard!r}")

print(f"{len(ids) - len(odd)} von {len(ids)} eindeutig")
if odd:
    print("Neu aufnehmen: npm run audio --", *odd)
