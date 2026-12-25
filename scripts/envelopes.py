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


for files, output in [
    (folder.glob("driver-*.mp3"), "levels.json"),
    ((folder.parents[1] / "content" / "voices").glob("auto-*.mp3"), "driver-levels.json"),
]:
    tracks = [measure(file) for file in sorted(files)]
    (folder / output).write_text(json.dumps(tracks) + "\n")
