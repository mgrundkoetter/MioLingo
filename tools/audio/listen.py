"""Transcribes a clip and decides whether it matches its text."""

import os
import re
import subprocess
import unicodedata
from pathlib import Path

import mlx_whisper
import numpy

MODEL = "mlx-community/whisper-large-v3-turbo"
LANGUAGE = os.environ.get("SPRACHE", "it")
ITALIAN = dict(enumerate(
    "uno due tre quattro cinque sei sette otto nove dieci undici dodici tredici quattordici quindici "
    "sedici diciassette diciotto diciannove venti".split(), start=1))
ITALIAN |= {30: "trenta", 40: "quaranta", 50: "cinquanta", 80: "ottanta", 100: "cento"}
ENGLISH = dict(enumerate(
    "one two three four five six seven eight nine ten eleven twelve".split(), start=1)) | {20: "twenty"}
FRENCH = dict(enumerate(
    "un deux trois quatre cinq six sept huit neuf dix onze douze".split(), start=1)) | {20: "vingt"}
SPANISH = dict(enumerate(
    "uno dos tres cuatro cinco seis siete ocho nueve diez once doce".split(), start=1)) | {20: "veinte", 30: "treinta"}
NUMBERS = {"it": ITALIAN, "en": ENGLISH, "fr": FRENCH, "es": SPANISH}[LANGUAGE]

# Schreibungen und Titel, die das Modell anders notiert
SAME = {"en": {"favorite": "favourite", "mister": "mr"}, "fr": {"mme": "madame", "papy": "papi"}}.get(LANGUAGE, {})


def plain(text: str) -> str:
    """Ignores accents, the silent h and whether numbers are spelled out."""
    text = unicodedata.normalize("NFD", text.lower()).replace("œ", "oe")
    text = re.sub(r"\w+", lambda m: SAME.get(m[0], m[0]), text)
    text = re.sub(r"\b\d+\b", lambda m: NUMBERS.get(int(m[0]), m[0]), text)
    return re.sub(r"[^a-gi-z0-9]", "", text)


def transcribe(path: Path) -> str:
    raw = subprocess.check_output(
        ["ffmpeg", "-loglevel", "error", "-i", path, "-af", "adelay=300,apad=pad_dur=0.3",
         "-f", "f32le", "-ac", "1", "-ar", "16000", "-"])
    audio = numpy.frombuffer(raw, numpy.float32).copy()
    return mlx_whisper.transcribe(audio, path_or_hf_repo=MODEL, language=LANGUAGE, temperature=0.0)["text"].strip()
