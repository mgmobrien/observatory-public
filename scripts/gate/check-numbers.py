#!/usr/bin/env python3
"""Recomputes the numbers on the site from Obsidian's counts and exits 1 if any disagree.

It shares no code with the site on purpose, so that a mistake there can't hide here. It reads the
files that `npm run build` makes, so build first.

The daily counts themselves are over 2 GB, and `npm run history` gets them. Without them this starts from
the totals in static/observatory/plugin-history/ and the files beside it. The nightly update runs it
with the daily counts before it sends new numbers here, so those totals have been checked too.

Usage: python3 scripts/gate/check-numbers.py
"""
import json
import sys
from collections import defaultdict
from datetime import date, timedelta
from multiprocessing import Pool
from pathlib import Path

RAW = Path('src/lib/data/observatory-raw/obsidian-plugins-downloads')
OUT = Path('static/observatory')
DERIVED = Path('src/lib/data/observatory-derived')
PAGES = OUT / 'page-data'
EXAMPLES = 5

problems = defaultdict(list)
checked = defaultdict(int)


def expect(name, found, wanted, about='', tolerance=0):
    checked[name] += 1
    same = found == wanted
    if not same and tolerance and None not in (found, wanted):
        same = abs(found - wanted) <= tolerance
    if not same:
        problems[name].append(f'{about}: the site has {found}, the counts give {wanted}')


def read(path):
    return json.loads(Path(path).read_text('utf-8'))


def read_day(path):
    day = date.fromisoformat(path.stem[-10:]).toordinal()
    totals, versions = {}, {}
    for id, entry in read(path).items():
        totals[id] = entry.pop('downloads', None)
        entry.pop('updated', None)
        versions[id] = {name: count for name, count in entry.items() if isinstance(count, int)}
    return day, totals, versions


def follow_versions(days):
    """Splits what `read_day` gives into the totals, and per plugin the downloads that versions had
    when they left the counts, by day. A version that comes back takes its downloads along, up to the
    count it comes back with."""
    all_totals, kept = [], defaultdict(dict)
    present, missing = {}, defaultdict(dict)
    for day, totals, versions in days:
        all_totals.append((day, totals))
        for id, now in versions.items():
            if totals[id] is None:
                continue
            before, away = present.get(id, {}), missing[id]
            for version in away.keys() & now.keys() - before.keys():
                away[version] = max(0, away[version] - now[version])
            for version in before.keys() - now.keys():
                away[version] = away.get(version, 0) + before[version]
            present[id] = now
            kept[id][day] = sum(away.values())
    return all_totals, kept


def saved_days():
    """The same as `follow_versions` gives, from the files in this repository"""
    newest = read(DERIVED / 'newest-counts.json')
    groups = [read(path) for path in sorted((OUT / 'plugin-history').glob('*.json'))]
    groups += [read(OUT / f'{name}-plugins.json') for name in ('departed', 'uncategorized')]
    groups.append({'dates': newest['dates'], 'plugins': newest['blocked']})
    all_days = [date.fromisoformat(day).toordinal() for day in newest['dates']]
    by_day, kept = {day: {} for day in all_days}, defaultdict(dict)
    for group in groups:
        if group['dates'] != newest['dates']:
            sys.exit('::error::The saved counts cover different days')
        for id, plugin in group['plugins'].items():
            history = plugin.get('history', plugin)
            total, away, left = 0, 0, dict(history.get('left', []))
            for i, change in enumerate(history['counts']):
                if change is not None:
                    day = all_days[history['start'] + i]
                    total += change
                    away += left.get(i, 0)
                    by_day[day][id] = total
                    kept[id][day] = away
    return list(by_day.items()), kept


def rises(totals):
    return sum(max(0, b - a) for a, b in zip(totals, totals[1:]))


def ranks(values):
    """Equal values share a place"""
    places, last = {}, (None, 0)
    for i, (id, value) in enumerate(sorted(values.items(), key=lambda item: -item[1]), 1):
        last = last if last[0] == value else (value, i)
        places[id] = last[1]
    return places


def main():
    files = sorted(RAW.glob('downloads-*.json'))
    with Pool() as pool:
        days, kept = follow_versions(pool.imap(read_day, files, chunksize=4)) if files else saved_days()
        plugin_files = pool.map(read, sorted((OUT / 'plugins').glob('*.json')), chunksize=200)
        plugin_pages = pool.map(read, sorted((PAGES / 'plugins').glob('*.json')), chunksize=200)
    history = defaultdict(list)
    # The totals with the versions that Obsidian no longer counts, which downloads are worked out from
    whole = defaultdict(list)
    for day, totals in days:
        for id, total in totals.items():
            if total is not None:
                history[id].append((day, total))
                whole[id].append((day, total + kept[id][day]))
    end = days[-1][0]
    collected = [date.fromordinal(day).isoformat() for day, _ in days]
    steady, regular = {}, {}
    for id, counts in whole.items():
        recent = {day: total for day, total in counts if day >= end - 15}
        totals = [recent.get(day) for day in range(end - 15, end + 1)]
        if None in totals:
            continue
        steps = [b - a for a, b in zip(totals, totals[1:])]
        # A total that stands still or falls is an uncounted day, which the site treats apart. With a
        # rise on every day there is nothing to interpret.
        if min(steps) > 0:
            steady[id] = (sum(steps[8:]), sum(steps[1:8]))
        # For a small plugin, a still total is a day without downloads
        if min(steps) > 0 or (min(steps) == 0 and max(steps) < 10):
            regular[id] = sum(steps[8:])

    # Files for agents
    current = {f['id']: f for f in plugin_files if f['rank']}
    totals = {id: history[id][-1][1] for id in current}
    overall = ranks(totals)
    # A plugin counts in every category that lists it
    classified = read(OUT / 'plugin-classifications.json')
    also_in = {id: plugin.get('alsoIn', []) for id, plugin in classified.items()}
    by_category = defaultdict(dict)
    for id, file in current.items():
        for category in {file['category']['id'], *also_in.get(id, [])}:
            by_category[category][id] = totals[id]
    places = {category: ranks(group) for category, group in by_category.items()}
    in_category = {id: places[file['category']['id']][id] for id, file in current.items()}
    for file in plugin_files:
        id = file['id']
        counts = history.get(id, [])
        if counts:
            expect('total downloads', file['downloads']['total'], counts[-1][1], id)
        last = date.fromisoformat(file['dataDate']).toordinal()
        for name, length in ('last7Days', 7), ('last30Days', 30), ('last365Days', 365):
            before = [i for i, (day, _) in enumerate(counts) if day <= last - length]
            wanted = rises([total for _, total in whole[id][before[-1]:]]) if before else None
            found = file['downloads'][name]
            expect(f'agent file, {name}', found and found['count'], wanted, id)
        if any((day['new'] or 0) < 0 for day in file['daily']):
            expect('daily downloads are never negative', 'a negative number', 'none', id)
        if id in current:
            expect('rank by total', file['rank']['overall'], overall[id], id)
            expect('rank in category', file['rank']['inCategory'], in_category[id], id)
            expect('plugins in the ranking', file['rank']['overallOf'], len(current), id)

    # Plugin pages: every count since the first one
    page_ids = [path.stem for path in sorted((PAGES / 'plugins').glob('*.json'))]
    for id, page in zip(page_ids, plugin_pages):
        counts = history.get(id, [])
        if page['history'] is None:
            expect('plugin page has its history', id in current, False, id)
            continue
        total, found, left = 0, [], dict(page['history'].get('left', []))
        away, wrong = 0, None
        for i, change in enumerate(page['history']['counts']):
            if change is not None:
                total += change
                away += left.get(i, 0)
                day = days[page['history']['start'] + i][0]
                found.append((collected[page['history']['start'] + i], total))
                if away != kept[id].get(day):
                    wrong = wrong or (day, away, kept[id].get(day))
        if wrong:
            expect('plugin page, versions no longer counted', *wrong[1:], f'{id} on {date.fromordinal(wrong[0])}')
        else:
            checked['plugin page, versions no longer counted'] += 1
        wanted = [(date.fromordinal(day).isoformat(), total) for day, total in counts]
        if found != wanted:
            first = next((pair for pair in zip(found, wanted) if pair[0] != pair[1]), (len(found), len(wanted)))
            expect('plugin page, daily totals', *first, id)
        else:
            checked['plugin page, daily totals'] += 1
        rank = page.get('totalRank')
        if rank and id in overall:
            expect('plugin page, rank by total', rank['rank'], overall[id], id)

    # The list of plugins, categories and what people follow must agree with one another
    directory = read(PAGES / 'directory.json')['plugins']
    weeks = {plugin['id']: plugin['week'] for plugin in directory}
    for id in regular.keys() & weeks.keys():
        expect('downloads this week', weeks[id], regular[id], id, 3)
    following = read(PAGES / 'following.json')['plugins']
    for id, week, change in zip(following['id'], following['week'], following['change']):
        if id in weeks:
            expect('week on the page of followed plugins', week, weeks[id], id)
        if id in steady and week is not None and change is not None and steady[id][1] > 200:
            value, before = steady[id]
            # A one-day jump is left out of a change, which the counts alone don't show
            if max_step(whole[id], end) < 5 * before / 7:
                wanted = round(value / before - 1, 3)
                # Also right: the same without the part that belongs to a missed day before the two weeks
                for value, before in without_late_counts(whole[id], end):
                    if abs(change - (value / before - 1)) <= 0.0011:
                        wanted = round(change, 3)
                expect('change on the week before', round(change, 3), wanted, id, 0.0011)

    categories = read(PAGES / 'categories.json')
    in_order = categories['categories']
    expect('number of plugins, list', len(directory), len(current))
    expect('number of plugins, homepage', read(OUT / 'ecosystem-growth.json')['pluginCount'], len(current))
    # New plugins can wait a day for their category
    known = {category['id'] for category in in_order}
    category_of = {p['id']: p['category'] for p in directory if p['category'] in known}
    expect('number of plugins, categories', categories['totalPlugins'], len(category_of))
    expect('downloads in all categories', categories['totalDownloads'], sum(totals[id] for id in category_of))
    for category in in_order:
        id = category['id']
        members = [p for p, home in category_of.items() if id in (home, *also_in.get(p, []))]
        expect('plugins in a category', category['pluginCount'], len(members), id)
        expect('category total', category['totalDownloads'], sum(totals[m] for m in members), id)
        expect('category week', category['value'], sum(weeks[m] or 0 for m in members), id)
        expect('category week, last bar', category['weeks'][-1], category['value'], id)

    # The page of the week
    ordered = sorted((week, id) for id, week in weeks.items() if week is not None)
    top = [week for week, _ in ordered[:-6:-1]]
    expect('most downloaded this week', [p['week'] for p in read(PAGES / 'this-week.json')['changes']['leaders']], top)
    first_seen = defaultdict(int)
    # The site leaves these out of its lists and totals
    seen = set(read(OUT / 'blocked-plugins.json')['plugins'])
    # A plugin that Obsidian counted but never listed has no record on the site, and isn't new either
    recorded = read(DERIVED / 'newest-counts.json')['plugins'].keys()
    for day, entries in days:
        for id in (entries.keys() & recorded) - seen:
            first_seen[day] += 1
        seen |= entries.keys()
    week = read(OUT / 'this-week.json')
    expect('new plugins this week', week['weeks'][-1]['added'], sum(first_seen[end - i] for i in range(7)))
    expect('last day of the week', week['end'], date.fromordinal(end).isoformat())
    expect('first day of the week', week['start'], (date.fromordinal(end) - timedelta(days=6)).isoformat())

    # The big file of the most downloaded plugins
    for plugin in read(OUT / 'top-plugins.json')['plugins']:
        found = {point['date']: point['downloads'] for point in plugin['data']}
        for day, total in history[plugin['id']]:
            day = date.fromordinal(day).isoformat()
            if day in found and found[day] != total:
                expect('top-plugins.json', found[day], total, f'{plugin["id"]} on {day}')
        values = list(found.values())
        fallen = [a for a, b in zip(values, values[1:]) if a > 0 and b == 0]
        expect('top-plugins.json has no missing day as zero', len(fallen), 0, plugin['id'])

    for name, count in checked.items():
        wrong = problems[name]
        print(f'{"WRONG" if wrong else "ok":5} {name}: {count:,} checked' + (f', {len(wrong):,} wrong' if wrong else ''))
        for line in wrong[:EXAMPLES]:
            print(f'        {line}')
    if any(problems.values()):
        print("::error::Some numbers on the site don't match Obsidian's counts. See the lines marked WRONG.")
        sys.exit(1)


def without_late_counts(counts, end):
    """Obsidian can add a missed day two to seven days late. When the missed day is older than the two
    weeks that a change compares, gives both weeks with that later day at its usual level."""
    totals = dict(counts)
    steps = {day: totals[day] - totals[day - 1] for day in range(end - 28, end + 1) if day in totals and day - 1 in totals}
    for missed in range(end - 21, end - 13):
        if steps.get(missed) != 0:
            continue
        for late in range(missed + 2, missed + 8):
            near = sorted(steps[day] for day in range(late - 7, late + 8) if day != late and steps.get(day))
            if not near or steps.get(late, 0) < 1.6 * near[len(near) // 2]:
                continue
            level = {**steps, late: near[len(near) // 2]}
            yield sum(level[end - i] for i in range(7)), sum(level[end - i] for i in range(7, 14))


def max_step(counts, end):
    totals = [total for day, total in counts if day >= end - 14]
    return max(b - a for a, b in zip(totals, totals[1:]))


if __name__ == '__main__':
    main()
