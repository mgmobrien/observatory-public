"""Makes the pictures and clips shown on plugin pages, from the makers' own repositories.

src/lib/data/plugin-media.json says which files to use and is edited by hand. This writes to
static/plugin-media/{id}/ and adds each file's size to plugin-media.json. Animations become
short MP4 clips with a still picture, because a GIF is many times larger.

Only list files that are stored in the repository and covered by its license, and only licenses
that allow copying. Needs git, ffmpeg and Pillow:

    python3 scripts/plugin-media/prepare_media.py [plugin id ...]
"""

import io
import json
import os
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
LIST = ROOT / "src/lib/data/plugin-media.json"
OUTPUT = ROOT / "static/plugin-media"
LICENSES = {"MIT", "GPL 3.0", "AGPL 3.0", "MPL 2.0", "Apache 2.0"}
WIDTHS = (1600, 800)
CLIP_WIDTH = 1200
CLIP_SECONDS = 40


def git(*args: str) -> bytes:
    env = {**os.environ, "GIT_TERMINAL_PROMPT": "0", "GIT_LFS_SKIP_SMUDGE": "1"}
    return subprocess.run(["git", *args], check=True, capture_output=True, env=env, timeout=120).stdout


def prepare(plugin_id: str, entry: dict) -> None:
    if not entry.get("pictures"):
        return
    if not re.fullmatch(r"[\w.-]+", plugin_id) or not re.fullmatch(r"[\w.-]+/[\w.-]+", entry["repo"]):
        raise ValueError(f"{plugin_id}: unexpected id or repository")
    if entry["license"] not in LICENSES:
        raise ValueError(f"{plugin_id}: {entry['license']} is not on the list of licenses")
    folder = OUTPUT / plugin_id
    folder.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as clone:
        git("init", "-q", clone)
        url = f"https://github.com/{entry['repo']}"
        git("-C", clone, "remote", "add", "origin", url)
        git("-C", clone, "config", "remote.origin.promisor", "true")
        git("-C", clone, "fetch", "-q", "--depth", "1", "--filter=blob:none", "origin", entry["commit"])
        show = lambda path: git("-C", clone, "show", f"{entry['commit']}:{path}")
        (folder / "LICENSE.txt").write_bytes(show(entry["licenseFile"]))
        for number, picture in enumerate(entry["pictures"], 1):
            data = show(picture["file"])
            image = Image.open(io.BytesIO(data))
            if getattr(image, "n_frames", 1) > 1:
                source = Path(clone) / "clip"
                source.write_bytes(data)
                target = folder / f"{number}.mp4"
                subprocess.run(
                    ["ffmpeg", "-v", "error", "-y", "-t", str(CLIP_SECONDS), "-i", source,
                     "-vf", f"fps=15,scale='trunc(min({CLIP_WIDTH},iw)/2)*2':-2:flags=lanczos,format=yuv420p",
                     "-an", "-c:v", "libx264", "-crf", "28", "-preset", "slow", "-movflags", "+faststart", target],
                    check=True, timeout=300,
                )
                picture["clip"] = True
                still = subprocess.run(
                    ["ffmpeg", "-v", "error", "-ss", str(picture.get("stillAt", 0)), "-i", target,
                     "-frames:v", "1", "-f", "image2pipe", "-c:v", "png", "-"],
                    check=True, capture_output=True, timeout=60,
                ).stdout
                image = Image.open(io.BytesIO(still))
            image = image.convert("RGBA")
            page = Image.new("RGBA", image.size, "white")
            page.alpha_composite(image)
            image = page.convert("RGB")
            if "crop" in picture:
                image = image.crop(picture["crop"])
            widest = min(WIDTHS[0], image.width)
            picture["width"] = widest
            picture["height"] = round(image.height * widest / image.width)
            for width in WIDTHS:
                size = min(width, image.width)
                small = image.resize((size, round(image.height * size / image.width)), Image.LANCZOS)
                small.save(folder / f"{number}-{width}.webp", quality=80, method=5)


def main() -> None:
    media = json.loads(LIST.read_text())
    ids = sys.argv[1:] or list(media)
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(lambda plugin_id: prepare(plugin_id, media[plugin_id]), ids))
    LIST.write_text(json.dumps(media, indent="\t", ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
