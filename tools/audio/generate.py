# /// script
# requires-python = ">=3.10,<3.14"
# dependencies = ["mlx-audio", "mlx-whisper", "soundfile"]
# ///
"""Records missing or outdated clips into the language pack and removes orphans.

Needs a Mac with Apple Silicon. Every take is transcribed, and takes that do
not match their text are repeated. Pass clip ids to record them again.
"""

import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy
import soundfile
from mlx_audio.tts.utils import load_model

from listen import plain, transcribe

HERE = Path(__file__).resolve().parent
PACK = HERE.parents[1] / "sprachen" / os.environ.get("SPRACHE", "it")
APP = json.loads((PACK / "app.json").read_text())
OUT = PACK / "public/audio"
MANIFEST = PACK / "audio.json"
MODEL = "mlx-community/Qwen3-TTS-12Hz-1.7B-Base-8bit"
TAKES = 5

# Die Stimmen sind mit Qwen3-TTS VoiceDesign entworfen, nicht aufgenommen.
VOICES = json.loads((PACK / "voices/voices.json").read_text())


def encode(wav: Path, mp3: Path) -> None:
    trim = "silenceremove=start_periods=1:start_threshold=-50dB"
    filters = f"{trim},loudnorm=I=-16:TP=-1.5,apad=pad_dur=0.15,adelay=60"
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-af", filters,
         "-ac", "1", "-ar", "24000", "-b:a", "48k", "-map_metadata", "-1", mp3],
        check=True,
    )


def record(model, clip: dict, mp3: Path) -> None:
    # Der Punkt gibt Einzelwörtern ein sauberes Ende.
    text = clip["text"].replace("\u202f", "")
    text = text if text[-1] in ".!?" else f"{text}."
    chunks = model.generate(
        text=text, lang_code=APP["speech"], max_tokens=400,
        ref_audio=str(PACK / f"voices/{clip['voice']}.wav"), ref_text=VOICES[clip["voice"]])
    audio = numpy.concatenate([numpy.array(c.audio) for c in chunks])
    with tempfile.NamedTemporaryFile(suffix=".wav") as wav:
        soundfile.write(wav.name, audio, model.sample_rate)
        encode(Path(wav.name), mp3)


def main() -> None:
    clips = json.loads(subprocess.check_output(["node", HERE / "clips.mjs"]))
    known = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    wanted = {c["id"]: {"text": c["text"], "voice": c["voice"]} for c in clips}
    again = set(sys.argv[1:])
    todo = [
        i for i, c in wanted.items()
        if i in again or known.get(i) != c or not (OUT / f"{i}.mp3").exists()
    ]

    OUT.mkdir(parents=True, exist_ok=True)
    done = {i: c for i, c in known.items() if wanted.get(i) == c and i not in todo}

    def save() -> None:
        ordered = {i: done[i] for i in wanted if i in done}
        MANIFEST.write_text(json.dumps(ordered, ensure_ascii=False, indent=1) + "\n")

    doubtful = {}
    if todo:
        model = load_model(MODEL)
        for number, clip_id in enumerate(todo, start=1):
            clip = wanted[clip_id]
            for _ in range(TAKES):
                record(model, clip, OUT / f"{clip_id}.mp3")
                heard = transcribe(OUT / f"{clip_id}.mp3")
                if plain(heard) == plain(clip["text"]):
                    break
            else:
                doubtful[clip_id] = heard
            done[clip_id] = clip
            if number % 25 == 0:
                save()
                print(f"{number} von {len(todo)}", flush=True)

    orphans = [f for f in OUT.glob("*.mp3") if f.stem not in wanted]
    for file in orphans:
        file.unlink()
    save()

    for clip_id, heard in doubtful.items():
        print(f"Prüfen: {clip_id} {wanted[clip_id]['text']!r} gehört als {heard!r}")
    print(f"{len(todo)} erzeugt, {len(orphans)} entfernt, {len(wanted)} insgesamt")


main()
