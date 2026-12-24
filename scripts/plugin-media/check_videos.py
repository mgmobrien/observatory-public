"""Checks that every video in plugin-media.json may still be played on observatory.md.

Some owners only allow a video on YouTube itself, and videos get deleted. Remove the ones this
lists. It loads the player the way our pages do and reads whether it would play:

    python3 scripts/plugin-media/check_videos.py
"""

import json
import re
import sys
import urllib.request
from pathlib import Path

LIST = Path(__file__).resolve().parents[2] / "src/lib/data/plugin-media.json"


def status(video_id: str) -> str:
    request = urllib.request.Request(
        f"https://www.youtube-nocookie.com/embed/{video_id}",
        headers={"Referer": "https://observatory.md/", "Accept-Language": "en"},
    )
    with urllib.request.urlopen(request, timeout=20) as answer:
        page = answer.read().decode("utf-8", "replace").replace('\\"', '"')
    found = re.search(r'previewPlayabilityStatus":\{"status":"(\w+)"', page)
    return found[1] if found else "no answer"


def main() -> None:
    media = json.loads(LIST.read_text())
    refused = 0
    for plugin_id, entry in media.items():
        if "video" in entry:
            answer = status(entry["video"]["youtube"])
            if answer != "OK":
                refused += 1
                print(f"{plugin_id}: {entry['video']['youtube']} {answer}")
    print(f"{refused} refused")
    sys.exit(refused > 0)


if __name__ == "__main__":
    main()
