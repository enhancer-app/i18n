# Pull requests opened with the workflow token do not start "Check translations", which the branch rules require.
# The workflow runs the same check itself and reports it here.
set -e
gh api "repos/$GITHUB_REPOSITORY/statuses/$(git rev-parse HEAD)" \
  --field state=success \
  --field context="Check translations" \
  --field description="Checked by $GITHUB_WORKFLOW" \
  --field target_url="$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID" \
  --silent
