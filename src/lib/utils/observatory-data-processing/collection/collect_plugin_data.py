"""Data collection for Obsidian plugin statistics.

This script handles several distinct periods in Obsidian's plugin stats tracking:

1. lishid Period (Oct-Dec 2020)
   - First Obsidian founder
   - Various early message formats:
     - "Update plugin stats." (25 commits)
     - "Update plugin stats" (2 commits)
     - "Update stats."
     - "Added stats file."
     - Other variations
   - Irregular frequency during ecosystem establishment

2. Erica Xu Period (Dec 2020 - Mar 4, 2022)
   - Second Obsidian founder
   - Two primary message formats:
     - "Update community-plugin-stats.json" (187 commits)
     - "Update plugin stats." (8 commits)
   - More regular updates, typically every few days

3. Bot Period (Mar 5, 2022 - Present)
   - Automated Obsidian Bot
   - Single consistent format:
     - "chore: Update plugin stats"
   - Daily updates at consistent times

The script handles all commit message patterns and adapts to the
different update frequencies across all periods.

Known anomalies:

    1. Obsidian Source Data Gap:
       - Date: 2025-01-13
       - Issue: No files exist in Obsidian's repository for this date
       - Verification: Confirmed by direct check of Obsidian's GitHub repository
       - Our handling: This gap in our data accurately reflects the source

    2. Download Count Reductions (verified in Obsidian's raw data):
       A plugin's total sometimes falls from one day to the next, because versions leave the
       counts. The falls we looked into match Obsidian's community-plugin-stats.json exactly.

    3. Major Plugin Removals (documented in Obsidian's commit history):
       - obsidian-advanced-slides temporary delisting:
         * Feb 5, 2023: Obsidian shows 400,422 downloads
         * Feb 6-15, 2023: Plugin removed from stats (verified in commit a4cf74e)
         * Feb 16, 2023: Returned with 370,252 downloads
         * Explanation: Found in Obsidian's commit message - temporary removal due to policy violation

       - sliding-panes-obsidian permanent removal:
         * Jan 4, 2024: Obsidian shows 417,201 downloads
         * Jan 5, 2024+: Plugin removed (verified in commit a4b015a)
         * Explanation: Found in Obsidian's commit message - feature promoted to core

"""

import click
import requests
import json
import os
import logging
import pytz
from datetime import datetime, timedelta
from typing import Dict, Any, List, Set, Optional
from dataclasses import dataclass, field
from requests.adapters import HTTPAdapter
from urllib3.util import Retry

logger = None
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
RAW_DATA_DIR = os.path.join(BASE_DIR, '../../../../lib/data/observatory-raw')


REPO_API = "https://api.github.com/repos/obsidianmd/obsidian-releases"
REPO_FILES = "https://raw.githubusercontent.com/obsidianmd/obsidian-releases"


class CommitFetchError(Exception):
    """Raised when commit history cannot be fetched safely."""


class MissingDayError(Exception):
    """Raised when the newest day that Obsidian published could not be saved."""


def build_session(backoff: float = 2) -> requests.Session:
    """GitHub is sometimes too busy for a moment, so every request is tried a few times."""
    session = requests.Session()
    retry = Retry(
        total=3,
        backoff_factor=backoff,
        status_forcelist=(429, 500, 502, 503, 504),
        respect_retry_after_header=False,
    )
    for scheme in ('https://', 'http://'):
        session.mount(scheme, HTTPAdapter(max_retries=retry))
    return session


session = build_session()

def get_utc_range_for_local_date(local_date: datetime) -> tuple[datetime, datetime]:
    """Convert a local (Pacific) date into UTC start/end times for that local day."""
    pacific_tz = pytz.timezone('America/Los_Angeles')

    # Start of day in Pacific time
    start = pacific_tz.localize(datetime.combine(local_date.date(), datetime.min.time()))
    # End of day in Pacific time
    end = pacific_tz.localize(datetime.combine(local_date.date() + timedelta(days=1), datetime.min.time()))

    # Convert to UTC
    utc_start = start.astimezone(pytz.UTC)
    utc_end = end.astimezone(pytz.UTC)

    return utc_start, utc_end

@dataclass
class CollectionStats:
    total_commits_processed: int = 0
    successful_downloads: int = 0
    failed_downloads: int = 0
    json_parse_errors: int = 0
    http_errors: int = 0
    duplicate_dates: int = 0
    downloads_processed: int = 0
    metadata_processed: int = 0
    removed_processed: int = 0
    unique_plugins_downloads: Set[str] = field(default_factory=set)
    unique_plugins_metadata: Set[str] = field(default_factory=set)
    unique_plugins_removed: Set[str] = field(default_factory=set)
    error_details: List[Dict[str, str]] = field(default_factory=list)
    processed_dates: Dict[str, List[str]] = field(default_factory=dict)
    plugins_only_in_downloads: Set[str] = field(default_factory=set)
    plugins_only_in_metadata: Set[str] = field(default_factory=set)
    mismatch_details: List[Dict[str, Any]] = field(default_factory=list)
    mismatch_dates: Dict[str, Dict[str, List[str]]] = field(default_factory=dict)
    missing: List[str] = field(default_factory=list)

    def __post_init__(self):
        self.error_details = []
        self.processed_dates = {}
        self.unique_plugins_downloads = set()
        self.unique_plugins_metadata = set()
        self.unique_plugins_removed = set()
        self.plugins_only_in_downloads = set()
        self.plugins_only_in_metadata = set()
        self.mismatch_details = []
        self.mismatch_dates = {}

    def add_error(self, date: str, file_type: str, error_type: str, details: str):
        self.error_details.append({
            'date': date,
            'file_type': file_type,
            'error_type': error_type,
            'details': details
        })

    def check_mismatch_for_date(self, date: str, downloads_plugins: Set[str], metadata_plugins: Set[str]):
        """Track mismatches for a specific date"""
        downloads_only = downloads_plugins - metadata_plugins
        metadata_only = metadata_plugins - downloads_plugins

        if downloads_only or metadata_only:
            self.mismatch_dates[date] = {
                'downloads_only': sorted(list(downloads_only)),
                'metadata_only': sorted(list(metadata_only))
            }

    def analyze_mismatches(self):
        """Analyze differences between downloads and metadata"""
        # All-time analysis
        self.plugins_only_in_downloads = self.unique_plugins_downloads - self.unique_plugins_metadata
        self.plugins_only_in_metadata = self.unique_plugins_metadata - self.unique_plugins_downloads

        # For each mismatched plugin, get first/last seen dates
        self.mismatch_details = []

        if self.plugins_only_in_downloads:
            detail = {
                'type': 'in_downloads_only',
                'plugins': [],
                'count': len(self.plugins_only_in_downloads)
            }
            for plugin in sorted(self.plugins_only_in_downloads):
                first_seen = None
                last_seen = None
                # Only look at dates we know we have files for
                for date in sorted(self.processed_dates.get('downloads', [])):
                    filename = f"downloads-{date}.json"
                    try:
                        with open(os.path.join(RAW_DATA_DIR, 'obsidian-plugins-downloads', filename)) as f:
                            data = json.load(f)
                            if plugin in data:
                                if first_seen is None:
                                    first_seen = date
                                last_seen = date
                    except Exception:
                        continue # Skip files that don't exist yet

                detail['plugins'].append({
                    'id': plugin,
                    'first_seen': first_seen,
                    'last_seen': last_seen
                })
            self.mismatch_details.append(detail)

        if self.plugins_only_in_metadata:
            detail = {
                'type': 'in_metadata_only',
                'plugins': [],
                'count': len(self.plugins_only_in_metadata)
            }
            for plugin in sorted(self.plugins_only_in_metadata):
                first_seen = None
                last_seen = None
                # Only look at dates we know we have files for
                for date in sorted(self.processed_dates.get('metadata', [])):
                    filename = f"metadata-{date}.json"
                    try:
                        with open(os.path.join(RAW_DATA_DIR, 'obsidian-plugins-metadata', filename)) as f:
                            data = json.load(f)
                            if any(p.get('id') == plugin for p in data):
                                if first_seen is None:
                                    first_seen = date
                                last_seen = date
                    except Exception:
                        continue # Skip files that don't exist yet

                detail['plugins'].append({
                    'id': plugin,
                    'first_seen': first_seen,
                    'last_seen': last_seen
                })
            self.mismatch_details.append(detail)

    def generate_report(self) -> str:
        report = ["=== Observatory Historical Data Collection Report ===\n"]

        report.append("Summary Statistics:")
        report.append(f"- Total commits processed: {self.total_commits_processed}")
        report.append(f"- Successful downloads: {self.successful_downloads}")
        report.append(f"- Failed downloads: {self.failed_downloads}")
        report.append(f"- JSON parse errors: {self.json_parse_errors}")
        report.append(f"- HTTP errors: {self.http_errors}")
        report.append(f"- Duplicate dates detected: {self.duplicate_dates}\n")

        report.append("Files Processed By Type:")
        report.append(f"- Downloads: {self.downloads_processed}")
        report.append(f"- Metadata: {self.metadata_processed}")
        report.append(f"- Removed: {self.removed_processed}\n")

        report.append("Unique Plugin Counts:")
        report.append(f"- Downloads files: {len(self.unique_plugins_downloads)} plugins")
        report.append(f"- Metadata files: {len(self.unique_plugins_metadata)} plugins")
        report.append(f"- Removed files: {len(self.unique_plugins_removed)} plugins")

        in_both = self.unique_plugins_downloads & self.unique_plugins_metadata
        report.append("\nCross-validation:")
        report.append(f"- Plugins in both downloads and metadata: {len(in_both)}")
        if len(in_both) != len(self.unique_plugins_downloads):
            report.append("  WARNING: Mismatch between downloads and metadata!")

        if self.mismatch_details:
            report.append("\nMismatch Analysis:")
            for detail in self.mismatch_details:
                report.append(f"\nPlugins only in {detail['type']} ({detail['count']}):")
                for plugin in detail['plugins']:
                    report.append(f"- {plugin['id']}")
                    report.append(f"  First seen: {plugin['first_seen']}")
                    report.append(f"  Last seen: {plugin['last_seen']}")

        if self.mismatch_dates:
            report.append("\nMismatch Timeline:")
            for date in sorted(self.mismatch_dates.keys()):
                mismatches = self.mismatch_dates[date]
                report.append(f"\nDate: {date}")
                if mismatches['downloads_only']:
                    report.append("  In downloads only:")
                    for plugin in mismatches['downloads_only']:
                        report.append(f"  - {plugin}")
                if mismatches['metadata_only']:
                    report.append("  In metadata only:")
                    for plugin in mismatches['metadata_only']:
                        report.append(f"  - {plugin}")

        report.append("\nFiles Collected By Type:")
        for file_type, dates in self.processed_dates.items():
            report.append(f"- {file_type}: {len(dates)} files")
            if dates:  # Only show date range if we have dates
                report.append(f"  Date range: {min(dates)} to {max(dates)}\n")
            else:
                report.append("  No files collected\n")

        if self.error_details:
            report.append("Error Details:")
            for error in self.error_details:
                report.append(
                    f"- {error['date']} | {error['file_type']} | {error['error_type']}"
                    f"\n  {error['details']}\n"
                )

        return "\n".join(report)

    def save_report(self, base_dir: str):
        self.analyze_mismatches()  # Analyze mismatches before generating report
        report = self.generate_report()
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        report_file = os.path.join(base_dir, f'collection_report_{timestamp}.txt')

        with open(report_file, 'w') as f:
            f.write(report)
            logger.info(f"Collection report saved to {report_file}")

def setup_logging():
    """Set up logging after ensuring directories exist"""
    log_format = '%(asctime)s [%(levelname)s] %(message)s'

    if not os.path.exists(RAW_DATA_DIR):
        os.makedirs(RAW_DATA_DIR)

    logging.basicConfig(
        level=logging.DEBUG,  # Changed from INFO to DEBUG
        format=log_format,
        # Console only. RAW_DATA_DIR is committed by the daily update, so a log file there would grow
        # the repository every day. GitHub Actions keeps the console output of each run.
        handlers=[logging.StreamHandler()]
    )
    return logging.getLogger(__name__)

def ensure_dirs() -> None:
    """Create directory structure if it doesn't exist"""
    dirs = [
        os.path.join(RAW_DATA_DIR, 'obsidian-plugins-downloads'),
        os.path.join(RAW_DATA_DIR, 'obsidian-plugins-metadata'),
        os.path.join(RAW_DATA_DIR, 'obsidian-plugins-removed')
    ]
    for d in dirs:
        if not os.path.exists(d):
            os.makedirs(d)
            logger.info(f"Created directory: {d}")

def build_github_headers(token: Optional[str] = None) -> Dict[str, str]:
    """Build GitHub API headers, omitting auth when no token is available."""
    headers = {
        'Accept': 'application/vnd.github.v3+json'
    }
    if token:
        headers['Authorization'] = f'token {token}'
    return headers

def should_retry_without_auth(response: requests.Response, headers: Dict[str, str]) -> bool:
    """Retry unauthenticated when a provided token is bad or cannot access the repo."""
    if 'Authorization' not in headers:
        return False

    if response.status_code == 401:
        return True

    if response.status_code != 403:
        return False

    response_text = response.text.lower()
    return (
        'bad credentials' in response_text
        or 'resource not accessible by integration' in response_text
    )

def validate_commits_response(response: requests.Response, context: str) -> list:
    """The commits in GitHub's answer. Anything else is an error, because an empty list would look
    like a quiet day."""
    if not response.ok:
        raise CommitFetchError(f"GitHub answered {response.status_code} for the commits of {context}")
    data = response.json()
    if not isinstance(data, list):
        raise CommitFetchError(f"GitHub gave no list of commits for {context}")
    return data

def validate_json_response(response: requests.Response, context: str) -> Dict[str, Any]:
    """Validate JSON response and handle errors"""
    try:
        if not response.ok:
            if response.status_code == 404:
                logger.error(f"File not found for {context}")
            elif response.status_code == 403:
                logger.error(f"Access denied for {context}")
            else:
                logger.error(f"HTTP error {response.status_code} for {context}: {response.text}")
            return {}

        data = response.json()

        # Basic validation based on context
        if context.endswith('community-plugin-stats.json'):
            if not isinstance(data, dict):
                logger.error(f"Invalid plugin stats format for {context}: expected dict, got {type(data)}")
                return {}
        elif context.endswith('community-plugins.json'):
            if not isinstance(data, list):
                logger.error(f"Invalid plugins format for {context}: expected list, got {type(data)}")
                return {}
        elif context.endswith('community-plugins-removed.json'):
            if not isinstance(data, list):
                logger.error(f"Invalid removed plugins format for {context}: expected list, got {type(data)}")
                return {}

        return data

    except json.JSONDecodeError as e:
        logger.error(f"JSON decode error for {context}: {str(e)}\nResponse text: {response.text[:200]}...")
        return {}
    except Exception as e:
        logger.error(f"Unexpected error processing {context}: {str(e)}")
        return {}

def filter_commits_by_date(commits: List[Dict]) -> Dict[str, Dict]:
    """Get last commit for each date."""
    logger.info(f"Filtering {len(commits)} commits...")

    # Group commits by date
    commits_by_date = {}
    for commit in commits:
        # Convert UTC to PST
        utc_time = datetime.strptime(commit['commit']['committer']['date'], "%Y-%m-%dT%H:%M:%SZ")
        utc_time = pytz.utc.localize(utc_time)
        local_time = utc_time.astimezone(pytz.timezone('America/Los_Angeles'))
        local_date = local_time.strftime("%Y-%m-%d")

        if local_date not in commits_by_date:
            commits_by_date[local_date] = []
        commits_by_date[local_date].append(commit)

    # For each date, get the commit with the latest timestamp
    final_commits = {}
    for date, day_commits in commits_by_date.items():
        # Sort commits for this day by timestamp
        day_commits.sort(key=lambda x: x['commit']['committer']['date'], reverse=True)
        # Take the latest one
        final_commits[date] = day_commits[0]
        logger.info(f"For {date}, selected commit {day_commits[0]['sha'][:7]} "
                   f"(last of {len(day_commits)} commits)")

    logger.info(f"Found commits on {len(final_commits)} unique dates:")
    for date in sorted(final_commits.keys()):
        logger.debug(f"- {date}: {final_commits[date]['sha'][:7]}")

    return final_commits

def filter_stats_commits_by_date(commits: List[Dict]) -> Dict[str, Dict]:
    """Get last stats commit for each local day (PST/GMT-7).

    Handles three historical periods:
    1. lishid Period (Oct-Dec 2020):
       - First Obsidian founder
       - Messages:
         - "Update plugin stats." (25 commits)
         - "Update plugin stats" (2 commits)
         - "Update stats."
         - "Added stats file."
       - Frequency: Irregular, establishing period

    2. Erica Xu Period (Dec 2020 - Mar 4, 2022):
       - Second Obsidian founder
       - Messages:
         - "Update community-plugin-stats.json" (187 commits)
         - "Update plugin stats." (8 commits)
       - Frequency: Every few days

    3. Bot Period (Mar 5, 2022 - Present):
       - By: Obsidian Bot
       - Message: "chore: Update plugin stats"
       - Frequency: Daily

    Args:
        commits: List of commit objects from GitHub API

    Returns:
        Dict mapping dates to their last commit of the day
    """
    logger.info(f"Filtering {len(commits)} stats commits...")

    # Accept all known formats for stats updates
    stats_commits = [
        commit for commit in commits
        if (
            # New format (post March 2022)
            (commit['commit']['author']['name'] == 'Obsidian Bot'
             and 'Update plugin stats' in commit['commit']['message'])
            or
            # Manual period formats (Nov 2020 - Mar 2022)
            ('Update community-plugin-stats.json' in commit['commit']['message'])
            or
            # Various early formats (Oct-Dec 2020)
            any(pattern in commit['commit']['message'].lower() for pattern in [
                'update plugin stats',
                'update stats',
                'added stats',
                'updated plugin stats',
            ])
        )
    ]

    # Group stats commits by local day (PST/GMT-7)
    commits_by_day = {}
    for commit in stats_commits:
        # Convert UTC to PST
        utc_time = datetime.strptime(commit['commit']['committer']['date'], "%Y-%m-%dT%H:%M:%SZ")
        utc_time = pytz.utc.localize(utc_time)
        local_time = utc_time.astimezone(pytz.timezone('America/Los_Angeles'))
        local_date = local_time.strftime("%Y-%m-%d")

        if local_date not in commits_by_day:
            commits_by_day[local_date] = []
        commits_by_day[local_date].append(commit)

    # Take latest commit for each local day
    final_commits = {}
    for date, day_commits in commits_by_day.items():
        # Sort by UTC time
        day_commits.sort(key=lambda x: x['commit']['committer']['date'])
        # Take the latest one
        final_commits[date] = day_commits[-1]
        logger.info(f"For local date {date}, selected commit {day_commits[-1]['sha'][:7]} "
                   f"(last of {len(day_commits)} commits)")

    logger.info(f"Found commits on {len(final_commits)} unique dates:")
    for date in sorted(final_commits.keys()):
        logger.debug(f"- {date}: {final_commits[date]['sha'][:7]}")

    return final_commits

def get_commits(headers: Dict[str, str], filepath: str, start_date: datetime, end_date: datetime) -> list:
    """Get commits for a specific file within date range"""
    try:
        url = f"{REPO_API}/commits"

        # Convert local date range to UTC
        utc_start, _ = get_utc_range_for_local_date(start_date)
        _, utc_end = get_utc_range_for_local_date(end_date)

        params = {
            'path': filepath,
            'since': utc_start.strftime("%Y-%m-%dT%H:%M:%SZ"),
            'until': utc_end.strftime("%Y-%m-%dT%H:%M:%SZ"),
            'per_page': 100
        }

        all_commits = []
        page = 1

        while True:
            params['page'] = page
            logger.info(f"Fetching page {page} of commits for {filepath}...")

            response = session.get(url, params=params, headers=headers, timeout=60)
            if should_retry_without_auth(response, headers):
                logger.warning(
                    "Authenticated request failed for %s; retrying without auth against public GitHub endpoints.",
                    filepath,
                )
                response = session.get(url, params=params, headers=build_github_headers(), timeout=60)
            commits = validate_commits_response(response, filepath)

            if not commits:
                break

            all_commits.extend(commits)

            if 'link' not in response.headers or 'next' not in response.headers['link']:
                break

            page += 1

        logger.info(f"Total commits found for {filepath}: {len(all_commits)}")
        for commit in all_commits:
            date_str = commit['commit']['committer']['date'][:10]
            logger.info(f"Commit {commit['sha'][:7]} on {date_str}")

        return all_commits

    except CommitFetchError:
        raise
    except (requests.RequestException, ValueError) as e:
        raise CommitFetchError(f"The commits of {filepath} could not be read: {e}") from e

def check_rate_limit(headers: Dict[str, str]) -> None:
    """Check GitHub API rate limit status"""
    try:
        response = requests.get(
            "https://api.github.com/rate_limit",
            headers=headers
        )
        if should_retry_without_auth(response, headers):
            logger.warning(
                "GitHub rate limit check failed with the provided token; retrying without auth."
            )
            response = requests.get(
                "https://api.github.com/rate_limit",
                headers=build_github_headers()
            )
        if response.ok:
            data = response.json()
            core = data['resources']['core']
            logger.info(f"GitHub API Rate Limit: {core['remaining']}/{core['limit']}")
            if core['remaining'] < 100:
                logger.warning("Low on API calls remaining!")
    except Exception as e:
        logger.error(f"Failed to check rate limit: {str(e)}")

def save_json_file(data: Dict[str, Any], filename: str, force: bool = False) -> bool:
    """Save JSON data to file with error handling"""
    try:
        if os.path.exists(filename) and not force:
            logger.info(f"Skipping existing file: {filename}")
            return True

        os.makedirs(os.path.dirname(filename), exist_ok=True)
        with open(filename, 'w') as f:
            json.dump(data, f, indent=2)
        logger.info(f"Successfully saved {filename}")
        return True
    except Exception as e:
        logger.error(f"Failed to save {filename}: {str(e)}")
        return False

def fetch_file(headers: Dict[str, str], filepath: str, sha: str, context: str) -> Any:
    """One version of a file, or something empty when GitHub doesn't give it."""
    try:
        response = session.get(f"{REPO_FILES}/{sha}/{filepath}", headers=headers, timeout=60)
        data = validate_json_response(response, context)
        if data:
            return data
    except requests.RequestException as e:
        logger.warning(f"{context}: {type(e).__name__}")
    # The busy spells of the file server can outlast the retries. GitHub's API has the same files.
    logger.warning(f"Asking GitHub's API for {context} instead")
    response = session.get(
        f"{REPO_API}/contents/{filepath}",
        params={'ref': sha},
        headers={**headers, 'Accept': 'application/vnd.github.raw+json'},
        timeout=60,
    )
    return validate_json_response(response, context)

def process_file(headers: Dict[str, str], filepath: str, file_type: str, stats: CollectionStats,
                start_date: datetime, end_date: datetime, force: bool = False) -> None:
    """Process a single file type (downloads, metadata, or removed)"""
    logger.info(f"\nProcessing {filepath}...")
    commits = get_commits(headers, filepath, start_date, end_date)
    stats.total_commits_processed += len(commits)

    # Get last commit for each date
    commits_by_date = filter_stats_commits_by_date(commits) if file_type == 'downloads' else filter_commits_by_date(commits)
    stats.processed_dates[file_type] = []
    # The update can run before a day is over, so the newest two are asked for again
    unfinished = sorted(commits_by_date)[-2:]

    for date_str, commit in commits_by_date.items():
        try:
            # Skip if outside date range
            commit_date = datetime.strptime(date_str, "%Y-%m-%d")
            if commit_date < start_date or commit_date > end_date:
                logger.info(f"Skipping commit from {date_str} - outside date range")
                continue

            filename = os.path.join(RAW_DATA_DIR, f'obsidian-plugins-{file_type}',
                                  f'{file_type}-{date_str}.json')

            try:
                saved = None
                if os.path.exists(filename) and not force:
                    with open(filename) as f:
                        saved = json.load(f)
                # Asking for every past day each night got us refused when GitHub was busy
                data = saved
                if saved is None or date_str in unfinished:
                    logger.info(f"Getting content for {filepath} at commit {commit['sha'][:7]} ({date_str})")
                    try:
                        data = fetch_file(headers, filepath, commit['sha'], f"{date_str}: {filepath}") or saved
                    except requests.RequestException:
                        if saved is None:
                            raise
                        logger.warning(f"Keeping the saved copy of {date_str}: {filepath}")

                if saved and data and file_type == 'metadata':
                    # A plugin can arrive, get its page, and leave the list on the same day. Without
                    # its entry the site would forget it, so this file can hold a few plugins more
                    # than Obsidian's own list at the end of the day.
                    now = {plugin.get('id') for plugin in data}
                    data = data + [plugin for plugin in saved if plugin.get('id') not in now]

                if data:
                    if save_json_file(data, filename, force or data != saved):
                        stats.successful_downloads += 1
                        stats.processed_dates[file_type].append(date_str)

                        # Update file type specific counters
                        if file_type == 'downloads':
                            stats.downloads_processed += 1
                            stats.unique_plugins_downloads.update(data.keys())
                        elif file_type == 'metadata':
                            stats.metadata_processed += 1
                            stats.unique_plugins_metadata.update(p.get('id') for p in data if 'id' in p)
                        elif file_type == 'removed':
                            stats.removed_processed += 1
                            stats.unique_plugins_removed.update(p.get('id') for p in data if 'id' in p)

            except requests.RequestException as e:
                stats.http_errors += 1
                stats.add_error(date_str, file_type, 'http_error', str(e))
                continue

        except Exception as e:
            stats.add_error(date_str, file_type, 'processing_error', str(e))
            continue

    # An older day that is missing is asked for again every night. Without the newest one the site
    # would show old numbers as if they were new.
    in_range = [d for d in commits_by_date if start_date <= datetime.strptime(d, "%Y-%m-%d") <= end_date]
    if in_range and max(in_range) not in stats.processed_dates[file_type]:
        stats.missing.append(f"{file_type} of {max(in_range)}")

@click.command()
@click.option('--token', envvar=['GITHUB_TOKEN', 'OBSERVATORY_GITHUB_TOKEN'], help='GitHub token')
@click.option('--lookback-days', default=60, help='Number of days to look back')
@click.option('--start-date', type=click.DateTime(formats=["%Y-%m-%d"]),
             default=None, help="Start date (YYYY-MM-DD), overrides lookback")
@click.option('--end-date', type=click.DateTime(formats=["%Y-%m-%d"]),
             default=None, help="End date (YYYY-MM-DD), defaults to today")
@click.option('--downloads/--no-downloads', default=True, help='Collect download stats')
@click.option('--metadata/--no-metadata', default=True, help='Collect plugin metadata')
@click.option('--removed/--no-removed', default=True, help='Collect removed plugins data')
@click.option('--force', is_flag=True, help='Overwrite existing files')
def historical_collection(
    token: str,
    lookback_days: int,
    start_date: Optional[datetime],
    end_date: Optional[datetime],
    downloads: bool,
    metadata: bool,
    removed: bool,
    force: bool
) -> None:
    """Collect Obsidian plugin data using commits API."""
    global logger
    logger = setup_logging()
    stats = CollectionStats()
    try:
        if token:
            logger.info("Using authenticated GitHub API access.")
        else:
            logger.warning("No GitHub token provided. Proceeding with public API access.")

        # Date handling
        if end_date is None:
            end_date = datetime.now()

        if start_date is None:
            start_date = end_date - timedelta(days=lookback_days)

        logger.info(f"Collection period: {start_date.date()} to {end_date.date()}")
        logger.info(f"File types: downloads={downloads}, metadata={metadata}, removed={removed}")
        logger.info(f"Force mode: {force}")

        ensure_dirs()

        headers = build_github_headers(token)

        check_rate_limit(headers)  # Check rate limit before starting

        files = {
            'community-plugin-stats.json': ('downloads', downloads),
            'community-plugins.json': ('metadata', metadata),
            'community-plugins-removed.json': ('removed', removed)
        }

        for filepath, (file_type, should_collect) in files.items():
            if should_collect:
                process_file(headers, filepath, file_type, stats, start_date, end_date, force)

        # Generate and save report
        logger.info("\nCollection completed. Generating report...")
        if stats.missing:
            raise MissingDayError(f"Obsidian published these, but they were not saved: {', '.join(stats.missing)}")
        stats.save_report(RAW_DATA_DIR)

    except Exception as e:
        logger.error(f"Fatal error in collection process: {str(e)}")
        stats.add_error('N/A', 'N/A', 'fatal_error', str(e))
        stats.save_report(RAW_DATA_DIR)
        raise click.ClickException(f"Collection failed: {str(e)}")


if __name__ == '__main__':
    historical_collection()
