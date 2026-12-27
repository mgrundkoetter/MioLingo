# /// script
# requires-python = ">=3.10,<3.14"
# dependencies = ["mlx-whisper", "numpy"]
# ///
"""Lists clips that do not sound like their text. Pass id prefixes to check only a part."""

import json
import os
import sys
from pathlib import Path

from listen import plain, transcribe

PACK = Path(__file__).resolve().parents[2] / "sprachen" / os.environ.get("SPRACHE", "it")
clips = json.loads((PACK / "audio.json").read_text())
wanted = tuple(sys.argv[1:]) or ("",)
ids = [i for i in clips if i.startswith(wanted)]
odd = []
for i in ids:
    heard = transcribe(PACK / f"public/audio/{i}.mp3")
    if plain(heard) != plain(clips[i]["text"]):
        odd.append(i)
        print(f"{i}: {clips[i]['text']!r} gehört als {heard!r}")

print(f"{len(ids) - len(odd)} von {len(ids)} eindeutig")
if odd:
    print("Neu aufnehmen: npm run audio --", *odd)
