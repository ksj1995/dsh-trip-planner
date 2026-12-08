#!/usr/bin/env bash
#
# Publish a build log to the `ci-logs` branch.
#
# Both workflows use this so the logic cannot drift apart. The branch is a
# plain file drop: each workflow publishes its own files, so they never
# overwrite each other.
#
# Usage:
#   bash scripts/publish-log.sh <src>:<dst> [<src>:<dst> ...] "<commit message>"
#
# Example:
#   bash scripts/publish-log.sh "ci-latest.log:ci-latest.log" \
#                            "ci-meta.txt:ci-meta.txt" \
#                            "chore: CI log for $SHA"
#
set -uo pipefail

BRANCH="ci-logs"
WORK="${RUNNER_TEMP:-/tmp}"

if [ "$#" -lt 2 ]; then
  echo "usage: publish-log.sh <src>:<dst> [...] \"<commit message>\""
  exit 1
fi

PAIRS=()
for arg in "$@"; do
  case "$arg" in
    *:*) PAIRS+=("$arg") ;;
  esac
done
MESSAGE="${!#}"
# drop the message from the pair list
LAST_INDEX=$(( ${#PAIRS[@]} - 1 ))
unset 'PAIRS[LAST_INDEX]'

if [ "${#PAIRS[@]}" -eq 0 ]; then
  echo "no files to publish"
  exit 1
fi

# Copy the sources outside the repository first: checking out the branch
# below replaces the working tree, which would otherwise discard them.
for pair in "${PAIRS[@]}"; do
  src="${pair%%:*}"
  dst="${pair##*:}"
  if [ -f "$src" ]; then
    cp "$src" "$WORK/$dst"
  else
    echo "missing $src" > "$WORK/$dst"
  fi
done

for attempt in 1 2 3; do
  git fetch -q origin "$BRANCH" 2>/dev/null || true
  if git show-ref --verify --quiet "refs/remotes/origin/$BRANCH"; then
    git checkout -B "$BRANCH" "origin/$BRANCH"
  else
    git checkout -B "$BRANCH"
  fi

  mkdir -p logs
  ADDED=()
  for pair in "${PAIRS[@]}"; do
    dst="${pair##*:}"
    cp "$WORK/$dst" "logs/$dst"
    ADDED+=("logs/$dst")
  done

  git add --force "${ADDED[@]}"
  git commit -m "$MESSAGE" || true

  if git push origin "$BRANCH"; then
    echo "published to ${BRANCH}: ${ADDED[*]}"
    exit 0
  fi
  echo "push attempt ${attempt} failed; retrying"
done

echo "::warning::could not publish the log to ${BRANCH}"
exit 0
