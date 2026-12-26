"""Measure mouth opening from the Bulbul takes and fallback clips in 40 ms windows."""

from array import array
import json
from pathlib import Path
from subprocess import check_output

folder = Path(__file__).resolve().parents[1] / "web" / "audio"


def measure(file):
    pcm = array(
        "h",
        check_output(
            ["ffmpeg", "-v", "error", "-i", file, "-ar", "24000", "-ac", "1", "-f", "s16le", "-"]
        ),
    )
    rms = [(sum(x * x for x in pcm[i : i + 960]) / 960) ** 0.5 for i in range(0, len(pcm), 960)]
    if max(rms) < 50:
        raise ValueError(f"{file.name} is silent")
    return [round(min(1, v * 1.35 / max(rms)), 2) for v in rms]


def save(filename, data):
    (folder / filename).write_text(json.dumps(data) + "\n")


save("levels.json", [measure(path) for path in sorted(folder.glob("driver-*.mp3"))])

content = folder.parents[1] / "content"
cast = {}
for chapter in json.loads((content / "book.json").read_text())["chapters"]:
    if "speaker" not in chapter:
        continue
    tracks = []
    for number, _ in enumerate(chapter["moments"], start=1):
        # Fail on a missing or ambiguous take instead of silently shifting the next line.
        (voice,) = (content / "voices").glob(f"{chapter['id']}-{number}-*.mp3")
        tracks.append(measure(voice))
    cast[chapter["id"]] = tracks

save("cast-levels.json", cast)
