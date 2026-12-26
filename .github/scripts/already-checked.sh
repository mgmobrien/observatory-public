#!/usr/bin/env bash
# When a pull request's checks already passed on the version being released, prints the id of that run,
# the commit it tested and which attempt that was, so that the release doesn't repeat them and can publish the site they
# built. Prints nothing when in any doubt.
#
#   .github/scripts/already-checked.sh <commit>
#
# Needs GH_TOKEN and GH_REPO.
set -euo pipefail

commit=$1
run_checks() {
	echo "Running the checks: $1" >&2
	exit 0
}

parents=$(gh api "repos/$GH_REPO/commits/$commit" --jq '[.parents[].sha] | join(" ")')
read -r _ pull_request more <<< "$parents"
[ -n "${pull_request:-}" ] && [ -z "${more:-}" ] || run_checks "$commit is not a merged pull request"

# A pull request's checks run on GitHub's trial merge into main, not on the pull request's own
# commit. check.yml puts that merge's commit at the end of the run's name.
read -r run tested attempt repository <<< "$(gh api "repos/$GH_REPO/actions/workflows/check.yml/runs?head_sha=$pull_request&event=pull_request&per_page=100" \
	--jq '.workflow_runs | sort_by(.run_started_at) | last | select(.conclusion == "success") | "\(.id) \(.display_title | capture("\\((?<sha>[0-9a-f]{40})\\)$").sha) \(.run_attempt) \(.head_repository.full_name)"')"
[ -n "${tested:-}" ] || run_checks "the pull request's last check did not pass"
# Its author can leave files in the cache of its checks, and a later, reviewed commit would be built
# and tested with them. A release's own checks never read that cache.
[ "$repository" = "$GH_REPO" ] || run_checks "the pull request came from outside this repository"

# Everything at the top of the repository, with a fingerprint of its contents, except what cannot
# affect the site or its checks. A change to .github counts, because the checks may be stricter.
site() {
	gh api "repos/$GH_REPO/git/trees/$1" \
		--jq '.tree[] | select(.path | test("^docs$|\\.md$") | not) | "\(.mode) \(.path) \(.sha)"'
}
before=$(site "$tested")
after=$(site "$commit")
# check.yml skips its steps when the trial merge changed only documents, so that success says nothing
# about the site. This looks at main as the trial merge had it, which is what check.yml compared.
base=$(gh api "repos/$GH_REPO/commits/$tested" --jq '.parents[0].sha')
[ "$(site "$base")" != "$before" ] || run_checks "the pull request changed only documents"
[ -n "$after" ] && [ "$before" = "$after" ] || run_checks "the checks passed on different contents"

echo "Already checked as $tested" >&2
echo "$run $tested $attempt"
