#!/usr/bin/env python3
"""
Shared utilities for GitHub API data collection scripts.
"""

import os
import json
import time
import datetime
import requests
import pandas as pd
from pathlib import Path
from typing import Optional, Dict, Any

# Configuration
BASE_DIR = Path(__file__).resolve().parent.parent.parent.parent
DATA_DIR = BASE_DIR / "data" / "observatory-raw"
METADATA_PATH = BASE_DIR / "data" / "observatory-standardized" / "obsidian_stats_metadata_processed.parquet"

class GitHubAPIClient:
    """Client for making GitHub API requests with rate limit handling."""
    
    def __init__(self, token: str, delay: float = 0.02):
        self.headers = {
            "Accept": "application/vnd.github.v3+json",
            "Authorization": f"token {token}"
        }
        self.delay = delay
        self.base_url = "https://api.github.com"

    def _handle_rate_limit(self, response: requests.Response) -> None:
        """Handle rate limiting by waiting if necessary."""
        if response.status_code == 403 and "rate limit" in response.text.lower():
            remaining = int(response.headers.get("X-RateLimit-Remaining", 0))
            if remaining <= 10:
                reset_time = int(response.headers.get("X-RateLimit-Reset", 0))
                wait_seconds = reset_time - int(time.time()) + 10
                print(f"Rate limit almost exhausted. Waiting {wait_seconds} seconds...")
                time.sleep(wait_seconds)

    def request(self, endpoint: str, method: str = "GET", **kwargs) -> Optional[Dict[str, Any]]:
        """Make a GitHub API request with rate limit handling."""
        url = f"{self.base_url}/{endpoint.lstrip('/')}"
        
        try:
            response = requests.request(method, url, headers=self.headers, **kwargs)
            self._handle_rate_limit(response)
            
            if self.delay:
                time.sleep(self.delay)
                
            response.raise_for_status()
            return response.json()
        except requests.RequestException as e:
            print(f"Error in GitHub API request to {endpoint}: {e}")
            return None

def get_active_plugins() -> pd.DataFrame:
    """Get list of active plugins with repo information."""
    try:
        df_metadata = pd.read_parquet(METADATA_PATH)
        active_plugins = df_metadata[df_metadata['status'] == 'active']
        return active_plugins[active_plugins['repo'].notna()]
    except Exception as e:
        print(f"Error loading plugin metadata: {e}")
        return pd.DataFrame()

def extract_repo_from_url(repo_url: str) -> Optional[str]:
    """Extract owner/repo from full GitHub URL."""
    if not repo_url or not isinstance(repo_url, str):
        return None
    return repo_url.replace("https://github.com/", "").strip("/")

def get_timestamp() -> str:
    """Get current UTC timestamp in our standard format."""
    return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d_%H%M%SZ")

def save_api_data(data: Dict[str, Any], endpoint: str, plugin_id: str) -> None:
    """Save API response data to a timestamped JSON file."""
    data_dir = DATA_DIR / f"github-api-{endpoint}"
    plugin_dir = data_dir / plugin_id
    
    # Create all parent directories
    plugin_dir.mkdir(parents=True, exist_ok=True)
    
    timestamp = get_timestamp()
    output_file = plugin_dir / f"{endpoint}_{timestamp}.json"
    
    with open(output_file, 'w') as f:
        json.dump(data, f, indent=2)
