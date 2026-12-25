"""Writes static/sky/moon.webp, the side of the moon that faces us, with north up and evenly lit, and
static/sky/moon-map.webp, a small map of all of it, for when it turns.

It comes from a map of the whole moon, 11,469 by 5,734 pixels, in the npm package globe.gl (MIT
license). It looks like NASA's own map from the Lunar Reconnaissance Orbiter, which is free to use.
backdrop.ts adds the light and the shadow. Needs numpy and Pillow, and only runs once.

    npm pack globe.gl && tar -xzf globe.gl-*.tgz
    python scripts/sky/make-moon.py package/example/moon-landing-sites/lunar_surface.jpg
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image

SIZE = 208
# The face is drawn larger first, so that it gets small in one good step
LARGE = 4 * SIZE
WIDE, HIGH = 4096, 2048
# About a pixel of the map for each one of the moon, at its middle on a sharp screen
MAP = (384, 192)
SKY = Path(__file__).resolve().parents[2] / "static" / "sky"

chart = np.asarray(Image.open(sys.argv[1]).convert("L").resize((WIDE, HIGH), Image.LANCZOS)).astype(float)

line = (np.arange(LARGE) + 0.5) / LARGE * 2 - 1
x, y = np.meshgrid(line, -line)
# Outside the disc its edge goes on, so that it stays clean when the picture gets smaller
shrink = np.minimum(1, 0.995 / np.maximum(np.hypot(x, y), 1e-6))
x, y = x * shrink, y * shrink
longitude, latitude = np.arctan2(x, np.sqrt(1 - x * x - y * y)), np.arcsin(y)

# The map between its pixels
across, down = (longitude / (2 * np.pi) + 0.5) * WIDE - 0.5, (0.5 - latitude / np.pi) * HIGH - 0.5
left, top = np.floor(across).astype(int), np.clip(np.floor(down).astype(int), 0, HIGH - 2)
across, down = across - left, np.clip(down - top, 0, 1)
upper, lower = (chart[row, left] * (1 - across) + chart[row, left + 1] * across for row in (top, top + 1))
face = upper * (1 - down) + lower * down


def save(gray, size, name):
    """At night the whole moon looks bright to us, so its dark plains are only a little darker, and the light is warm"""
    shade = 0.66 + 0.34 * np.clip((gray - 62) / 138, 0, 1.02)
    colors = shade[..., None] * np.array([255, 250, 238])
    picture = Image.fromarray(np.clip(colors, 0, 255).astype("uint8")).resize(size, Image.LANCZOS)
    picture.save(SKY / name, quality=88, method=6)
    print(f"{name}: {(SKY / name).stat().st_size} bytes")


save(face, (SIZE, SIZE), "moon.webp")
save(chart, MAP, "moon-map.webp")
