"""Writes static/sky/moon.webp: the side of the moon that faces us, with north up and evenly lit.

It comes from a map of the whole moon, moonSmall.jpg in the npm package @cesium/engine (Apache 2.0
license). backdrop.ts adds the light and the shadow. Needs numpy and Pillow, and only runs once.

    npm pack @cesium/engine && tar -xzf cesium-engine-*.tgz
    python scripts/sky/make-moon.py package/Source/Assets/Textures/moonSmall.jpg
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

SIZE = 160
OUT = Path(__file__).resolve().parents[2] / "static" / "sky" / "moon.webp"

chart = Image.open(sys.argv[1]).convert("L")
detail, plains = (np.asarray(chart.filter(ImageFilter.GaussianBlur(blur))).astype(float) for blur in (0.6, 3))


def sample(picture, longitude, latitude):
    """The map between its pixels, which are 256 by 128"""
    x, y = (longitude / (2 * np.pi) + 0.5) * 256 - 0.5, (0.5 - latitude / np.pi) * 128 - 0.5
    left, top = np.floor(x).astype(int), np.clip(np.floor(y).astype(int), 0, 126)
    across, down = x - left, np.clip(y - top, 0, 1)
    upper, lower = (
        picture[row, left % 256] * (1 - across) + picture[row, (left + 1) % 256] * across for row in (top, top + 1)
    )
    return upper * (1 - down) + lower * down


line = (np.arange(SIZE) + 0.5) / SIZE * 2 - 1
x, y = np.meshgrid(line, -line)
far = np.hypot(x, y)
# Outside the disc its edge goes on, so that it stays clean when the picture gets smaller
shrink = np.minimum(1, 0.985 / np.maximum(far, 1e-6))
x, y = x * shrink, y * shrink
place = np.arctan2(x, np.sqrt(1 - x * x - y * y)), np.arcsin(y)
broad = sample(plains, *place)
fine = sample(detail, *place) - broad
# The map is pale and shows every crater the same. From far away the dark plains stand out.
dark, light = np.percentile(broad[far < 1], [3, 90])
shade = 95 + 140 * np.clip((broad - dark) / (light - dark), 0, 1) + 0.7 * fine
Image.fromarray(np.clip(shade, 0, 255).astype("uint8")).save(OUT, quality=82, method=6)
print(f"{OUT.name}: {OUT.stat().st_size} bytes")
