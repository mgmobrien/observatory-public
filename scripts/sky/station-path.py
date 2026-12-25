"""Writes static/sky/station.json: the path of the International Space Station for the coming days.

NASA publishes where the station will be for about two weeks ahead, with its planned maneuvers, for
anyone to use: https://spotthestation.nasa.gov/trajectory_data.cfm. This turns each day into a few
numbers that src/lib/sky/heavens.ts reads. Only the standard library is needed.

    python scripts/sky/station-path.py [file]

When NASA can't be reached, the file from the days before stays, and it runs out by itself: on a
day without a path the site shows no station.
"""

import json
import math
import sys
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

SOURCE = "https://nasa-public-data.s3.amazonaws.com/iss-coords/current/ISS_OEM/ISS.OEM_J2K_EPH.txt"
OUT = Path(__file__).resolve().parents[2] / "static" / "sky" / "station.json"
DAYS = 6
#: Kilometers that the short path may be off, less than a tenth of the station's height
WORST = 45


def fit(times, values, degree):
    """Least squares, solved by elimination: the numbers a + b t + c t² closest to the values"""
    size = degree + 1
    rows = [
        [sum(t ** (i + j) for t in times) for j in range(size)] + [sum(v * t**i for t, v in zip(times, values))]
        for i in range(size)
    ]
    for i in range(size):
        pivot = max(range(i, size), key=lambda r: abs(rows[r][i]))
        rows[i], rows[pivot] = rows[pivot], rows[i]
        for r in range(size):
            if r != i:
                share = rows[r][i] / rows[i][i]
                rows[r] = [a - share * b for a, b in zip(rows[r], rows[i])]
    return [rows[i][size] / rows[i][i] for i in range(size)]


def unwrapped(angles):
    out = []
    for angle in angles:
        out.append(angle if not out else out[-1] + (angle - out[-1] + math.pi) % (2 * math.pi) - math.pi)
    return out


def path_of(day, points):
    """The numbers for one day, and how far they are off at worst, in kilometers"""
    times = [((moment - day).total_seconds() / 86400) - 0.5 for moment, *_ in points]
    size = sum(math.hypot(*p[1:4]) for p in points) / len(points)
    nodes, tilts, alongs = [], [], []
    for _, x, y, z, vx, vy, vz in points:
        hx, hy, hz = y * vz - z * vy, z * vx - x * vz, x * vy - y * vx
        node = math.atan2(hx, -hy)
        nodes.append(node)
        tilts.append(math.acos(hz / math.hypot(hx, hy, hz)))
        flat = x * math.cos(node) + y * math.sin(node)
        side = -x * math.sin(node) + y * math.cos(node)
        alongs.append(math.atan2(side * math.cos(tilts[-1]) + z * math.sin(tilts[-1]), flat))
    tilt = sum(tilts) / len(tilts)
    node = fit(times, unwrapped(nodes), 1)
    along = fit(times, unwrapped(alongs), 2)
    worst = 0
    for t, (_, x, y, z, *_v) in zip(times, points):
        n = node[0] + node[1] * t
        a = along[0] + along[1] * t + along[2] * t * t
        cx, cy = math.cos(a), math.sin(a)
        guess = (
            size * (cx * math.cos(n) - cy * math.cos(tilt) * math.sin(n)),
            size * (cx * math.sin(n) + cy * math.cos(tilt) * math.cos(n)),
            size * cy * math.sin(tilt),
        )
        worst = max(worst, math.dist(guess, (x, y, z)))
    return {
        "day": day.strftime("%Y-%m-%d"),
        "size": round(size, 1),
        "tilt": round(tilt, 5),
        "node": [round(n, 5) for n in node],
        "along": [round(n, 5) for n in along],
    }, worst


def main():
    if len(sys.argv) > 1:
        text = Path(sys.argv[1]).read_text()
    else:
        with urllib.request.urlopen(SOURCE, timeout=60) as answer:
            text = answer.read().decode()

    by_day = {}
    for line in text.splitlines():
        parts = line.split()
        if len(parts) == 7 and parts[0][:2] == "20":
            moment = datetime.fromisoformat(parts[0]).replace(tzinfo=timezone.utc)
            day = moment.replace(hour=0, minute=0, second=0, microsecond=0)
            by_day.setdefault(day, []).append((moment, *map(float, parts[1:])))

    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    paths = []
    for day in (today + timedelta(days=i) for i in range(DAYS)):
        points = by_day.get(day, [])
        # A day needs its whole path, and one with a maneuver can bend too far for these few numbers
        if len(points) < 300:
            continue
        path, worst = path_of(day, points)
        print(f"{path['day']}: off by {worst:.0f} km at worst")
        if worst < WORST:
            paths.append(path)
    if not paths:
        sys.exit("NASA's file holds no usable path for the coming days")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(paths, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
