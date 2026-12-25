# /// script
# requires-python = ">=3.10,<3.14"
# dependencies = ["kokoro-onnx", "soundfile"]
# ///
"""Creates missing or outdated clips in public/audio and removes orphans."""

import json
import subprocess
import tempfile
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/audio"
MANIFEST = ROOT / "content/audio.json"
MODELS = Path(__file__).parent / ".models"
RELEASE = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0"


def model(name: str) -> str:
    path = MODELS / name
    if not path.exists():
        MODELS.mkdir(exist_ok=True)
        print(f"Lade {name} …")
        part = path.with_suffix(".part")
        urllib.request.urlretrieve(f"{RELEASE}/{name}", part)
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
    todo = [i for i, c in wanted.items() if known.get(i) != c or not (OUT / f"{i}.mp3").exists()]

    OUT.mkdir(parents=True, exist_ok=True)
    if todo:
        import soundfile
        from kokoro_onnx import Kokoro

        kokoro = Kokoro(model("kokoro-v1.0.onnx"), model("voices-v1.0.bin"))
        with tempfile.TemporaryDirectory() as tmp, ThreadPoolExecutor(4) as pool:
            jobs = []
            for clip_id in todo:
                clip = wanted[clip_id]
                samples, rate = kokoro.create(clip["text"], voice=clip["voice"], speed=0.9, lang="it")
                wav = Path(tmp) / f"{clip_id}.wav"
                soundfile.write(wav, samples, rate)
                jobs.append(pool.submit(encode, wav, OUT / f"{clip_id}.mp3"))
            for job in jobs:
                job.result()

    orphans = [f for f in OUT.glob("*.mp3") if f.stem not in wanted]
    for file in orphans:
        file.unlink()

    MANIFEST.write_text(json.dumps(wanted, ensure_ascii=False, indent=1) + "\n")
    print(f"{len(todo)} erzeugt, {len(orphans)} entfernt, {len(wanted)} insgesamt")


main()
