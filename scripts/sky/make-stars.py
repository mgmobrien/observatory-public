"""Writes the stars for the sky behind the pages: static/sky/stars-*.bin.

They come from the Hipparcos catalogue of the European Space Agency (1997), as the npm package
d3-celestial (BSD license) carries it in data/stars.14.json. Stars don't move enough for this to be
run again.

    npm pack d3-celestial@0.7.35 && tar -xzf d3-celestial-0.7.35.tgz
    python scripts/sky/make-stars.py package/data/stars.14.json

Four bytes for each star, brightest first: 16 bits right ascension, 15 bits declination, and 1 bit for a
warm color. src/lib/sky/heavens.ts reads them. Each file holds the brightest of the next, and a visit
fetches the smallest that is enough: STAR_FILES in backdrop.ts must know the same numbers.
"""

import json
import struct
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / "static" / "sky"
FILES = {"stars-1": 12000, "stars-2": 25000, "stars-3": 50000, "stars-4": None}

stars = []
for star in json.load(open(sys.argv[1], encoding="utf-8"))["features"]:
    across, north = star["geometry"]["coordinates"]
    warm = float(star["properties"].get("bv") or 0) > 0.8
    stars.append((star["properties"]["mag"], across % 360, north, warm))

stars.sort()
OUT.mkdir(parents=True, exist_ok=True)
for name, most in FILES.items():
    file = OUT / f"{name}.bin"
    file.write_bytes(
        b"".join(
            struct.pack(">HH", round(across / 360 * 65536) % 65536, round((north / 180 + 0.5) * 32767) << 1 | warm)
            for _, across, north, warm in stars[:most]
        )
    )
    print(f"{file.name}: {len(stars[:most])} stars, {file.stat().st_size} bytes")
