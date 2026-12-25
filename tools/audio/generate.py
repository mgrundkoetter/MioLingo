# /// script
# requires-python = ">=3.10,<3.14"
# dependencies = ["piper-tts"]
# ///
"""Creates missing or outdated clips in public/audio and removes orphans.

Pass clip ids to record them again. Every take sounds slightly different.
"""

import json
import subprocess
import sys
import tempfile
import urllib.request
import wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/audio"
MANIFEST = ROOT / "content/audio.json"
MODELS = Path(__file__).parent / ".models"
VOICES = "https://huggingface.co/rhasspy/piper-voices/resolve/main/it/it_IT/serena/high"


def model(name: str) -> str:
    path = MODELS / name
    if not path.exists():
        MODELS.mkdir(exist_ok=True)
        print(f"Lade {name} …")
        part = path.with_suffix(".part")
        urllib.request.urlretrieve(f"{VOICES}/{name}", part)
        part.rename(path)
    return str(path)


def encode(wav: Path, mp3: Path) -> None:
    trim = "silenceremove=start_periods=1:start_threshold=-50dB"
    filters = f"{trim},loudnorm=I=-16:TP=-1.5,apad=pad_dur=0.15,adelay=60"
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-af", filters,
         "-ac", "1", "-ar", "24000", "-b:a", "48k", "-map_metadata", "-1", mp3],
        check=True,
    )


def main() -> None:
    clips = json.loads(subprocess.check_output(["node", Path(__file__).parent / "clips.mjs"]))
    known = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    wanted = {c["id"]: {"text": c["text"], "voice": c["voice"]} for c in clips}
    again = set(sys.argv[1:])
    todo = [
        i for i, c in wanted.items()
        if i in again or known.get(i) != c or not (OUT / f"{i}.mp3").exists()
    ]

    OUT.mkdir(parents=True, exist_ok=True)
    if todo:
        from piper_tts import PiperVoice, SynthesisConfig

        name = f"{clips[0]['voice']}.onnx"
        model(f"{name}.json")
        voice = PiperVoice.load(model(name))
        config = SynthesisConfig(length_scale=1.15)
        with tempfile.TemporaryDirectory() as tmp, ThreadPoolExecutor(4) as pool:
            jobs = []
            for clip_id in todo:
                # Der Punkt gibt Einzelwörtern ein sauberes Ende.
                text = wanted[clip_id]["text"]
                text = text if text[-1] in ".!?" else f"{text}."
                wav = Path(tmp) / f"{clip_id}.wav"
                with wave.open(str(wav), "wb") as file:
                    voice.synthesize_wav(text, file, syn_config=config)
                jobs.append(pool.submit(encode, wav, OUT / f"{clip_id}.mp3"))
            for job in jobs:
                job.result()

    orphans = [f for f in OUT.glob("*.mp3") if f.stem not in wanted]
    for file in orphans:
        file.unlink()

    MANIFEST.write_text(json.dumps(wanted, ensure_ascii=False, indent=1) + "\n")
    print(f"{len(todo)} erzeugt, {len(orphans)} entfernt, {len(wanted)} insgesamt")


main()
