#!/usr/bin/env python3
"""Makes the numbers for /guides/falling-downloads from Obsidian's raw counts.

The article is about one moment, so its numbers stay as they were on END. Run this again only to
change how they are worked out: python3 scripts/falling-downloads.py

Automated requests fetched each of a plugin's ten newest versions equally often. So the ordinary
rise of its older versions, times the number of versions fetched, estimates how many there were:

- middle: the median rise of the older versions, newest left out
- low: the smallest rise among them, which every version shares
- high: everything the versions before the two newest gained, whoever asked for them

A plugin with fewer than three versions gives nothing to compare, so none of its downloads are
counted as automated.
"""
import json
import re
from datetime import date, timedelta
from multiprocessing import Pool
from pathlib import Path
from statistics import median

RAW = Path('src/lib/data/observatory-raw/obsidian-plugins-downloads')
TO = Path('src/routes/guides/falling-downloads/numbers.json')
END = date(2026, 12, 22)
WEEKS = 26
YEARS = [2022, 2023, 2024, 2025, 2026]
FETCHED = 10
# A plugin whose older versions show the pattern plainly, before and after it stopped
EXAMPLE = '3d-semantic-graph'
EXAMPLE_WEEKS = [date(2026, 10, 20), END]


def read(day):
    path = RAW / f'downloads-{day}.json'
    if not path.exists():
        return None
    return {
        id: entry
        for id, entry in json.loads(path.read_text('utf-8')).items()
        if isinstance(entry, dict) and isinstance(entry.get('downloads'), int)
    }


def order(version):
    return ([int(n) for n in re.findall(r'\d+', version)] + [0] * 4)[:4]


def week(end):
    """Downloads in the seven days to `end`: all of them, and the automated share, low to high"""
    before, after = read(end - timedelta(7)), read(end)
    if before is None or after is None:
        return None
    total, automated = 0, [0, 0, 0]
    for id, new in after.items():
        old = before.get(id)
        # A total that Obsidian lowered says nothing about the week
        if not old or new['downloads'] < old['downloads']:
            continue
        gained = new['downloads'] - old['downloads']
        total += gained
        versions = sorted(
            (v for v in new if v not in ('downloads', 'updated') and isinstance(new[v], int)),
            key=order,
        )
        rises = [
            max(0, new[v] - old[v]) for v in versions[-FETCHED:-1] if isinstance(old.get(v), int)
        ]
        if len(rises) < 2:
            continue
        fetched = min(FETCHED, len(versions))
        earlier = sum(
            max(0, new[v] - old[v]) for v in versions[:-2] if isinstance(old.get(v), int)
        )
        for i, guess in enumerate((min(rises) * fetched, median(rises) * fetched, earlier)):
            automated[i] += min(gained, guess)
    low, middle, high = map(round, automated)
    return {'end': end.isoformat(), 'total': total, 'low': low, 'middle': middle, 'high': high}


def example(end):
    before, after = read(end - timedelta(7))[EXAMPLE], read(end)[EXAMPLE]
    versions = sorted((v for v in after if v not in ('downloads', 'updated')), key=order)
    return {'end': end.isoformat(), 'versions': [[v, after[v] - before.get(v, 0)] for v in versions]}


def main():
    ends = [END - timedelta(7 * i) for i in reversed(range(WEEKS))]
    # Whole weeks back keep the same weekdays: seven weeks before the one to December 22, to four after
    seasons = [
        [END - timedelta(7 * (52 * (2026 - year) + i)) for i in range(7, -5, -1)] for year in YEARS
    ]
    wanted = sorted({*ends, *(end for season in seasons for end in season if end <= END)})
    with Pool() as pool:
        found = dict(zip(wanted, pool.map(week, wanted)))
    TO.write_text(
        json.dumps(
            {
                'weeks': [found[end] for end in ends],
                'example': [example(end) for end in EXAMPLE_WEEKS],
                'seasons': [
                    {
                        'year': year,
                        'weeks': [
                            found.get(end) and {
                                'end': end.isoformat(),
                                'people': found[end]['total'] - found[end]['middle'],
                            }
                            for end in season
                        ],
                    }
                    for year, season in zip(YEARS, seasons)
                ],
            },
            indent='\t',
        )
        + '\n',
        'utf-8',
    )


if __name__ == '__main__':
    main()
