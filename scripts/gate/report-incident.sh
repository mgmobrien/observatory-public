#!/usr/bin/env bash
# Keeps one open "incident" issue per title: opened on failure, closed on success.
#
# Usage: report-incident.sh <title> <success|failure> <message>
# Needs GH_TOKEN, GH_REPO and RUN_URL.
set -euo pipefail
title=$1 result=$2 message=$3

open=$(gh issue list --label incident --state open --limit 100 --json number,title |
	jq -r --arg title "$title" '[.[] | select(.title == $title)][0].number // empty')

if [ "$result" = failure ] && [ -z "$open" ]; then
	gh label create incident --color B60205 --description "Something broke and needs a fix" --force
	gh issue create --title "$title" --label incident --body "$message

[Failed run]($RUN_URL)"
elif [ "$result" = success ] && [ -n "$open" ]; then
	gh issue close "$open" --comment "Working again. [Run]($RUN_URL)"
fi
