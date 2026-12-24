"""Download metrics derived from Obsidian's daily stats files."""

import json
from datetime import date


def _file_date(path):
    return date.fromisoformat(path.stem.replace('downloads-', ''))


def latest_download_metrics(download_files, plugin_ids):
    """Get each plugin's latest lifetime total and its downloads on the latest day.

    The files hold lifetime totals, and plugins sometimes drop out of them for a while.
    A missing entry means "unknown", not zero, so each plugin is compared with the last
    total it had. Growth across a gap is averaged over the days it covers. This mirrors
    buildDownloadHistory in download-history.ts.

    Args:
        download_files (list): Paths of downloads-YYYY-MM-DD.json files, oldest first
        plugin_ids (iterable): Plugins to report on
    """
    latest_date = _file_date(download_files[-1])
    recent = {plugin_id: [] for plugin_id in plugin_ids}
    pending = set(recent)

    # Walk back until every plugin has its two most recent totals.
    for path in reversed(download_files):
        if not pending:
            break
        with open(path) as f:
            data = json.load(f)
        for plugin_id in list(pending):
            total = data.get(plugin_id, {}).get('downloads')
            if total is None:
                continue
            recent[plugin_id].append((_file_date(path), total))
            # A plugin missing from the latest file has no known downloads for that day,
            # so its last total is all that is needed.
            if len(recent[plugin_id]) == 2 or recent[plugin_id][0][0] != latest_date:
                pending.discard(plugin_id)

    metrics = {}
    for plugin_id, totals in recent.items():
        daily = 0
        if len(totals) == 2:
            (current_date, current), (previous_date, previous) = totals
            growth = max(0, current - previous)
            span = (current_date - previous_date).days
            daily = growth - growth * (span - 1) // span
        metrics[plugin_id] = {
            'totalDownloads': totals[0][1] if totals else 0,
            'dailyDownloads': daily,
        }
    return metrics
