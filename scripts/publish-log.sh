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

# A committer identity is required for the commit below. The runner does not
# provide one by default, and a missing identity makes "git commit" fail —
# which would silently publish nothing.
git config user.name  "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"

if [ "$#" -lt 2 ]; then
  echo "usage: publish-log.sh <src>:<dst> [...] \"<commit message>\""
  exit 1
fi

# The last argument is the commit message; everything before it is a
# source:destination pair.
MESSAGE="${!#}"
ARGS=()
for arg in "${@:1:$#-1}"; do
  case "$arg" in
    *:*) ARGS+=("$arg") ;;
  esac
done

if [ "${#ARGS[@]}" -eq 0 ]; then
  echo "no files to publish"
  exit 1
fi

# Work outside the repository: the checkout below replaces the working tree,
# which would otherwise discard the files we are about to publish.
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

for pair in "${ARGS[@]}"; do
  src="${pair%%:*}"
  dst="${pair##*:}"
  if [ -f "$src" ]; then
    cp "$src" "$WORK/$dst"
  else
    echo "missing $src" > "$WORK/$dst"
  fi
done

for attempt in 1 2 3; do
  # An explicit refspec: the runner checks out with a shallow clone, so the
  # remote-tracking ref for another branch is not there by default.
  git fetch -q origin "+refs/heads/${BRANCH}:refs/remotes/origin/${BRANCH}" 2>/dev/null || true

  # -f discards whatever the build left in the working tree; without it a
  # modified file that differs between the two branches aborts the switch and
  # the push never happens.
  if git show-ref --verify --quiet "refs/remotes/origin/${BRANCH}"; then
    git checkout -f -B "$BRANCH" "refs/remotes/origin/${BRANCH}" || true
  else
    git checkout -f -B "$BRANCH" || true
  fi

  mkdir -p logs
  ADDED=()
  for pair in "${ARGS[@]}"; do
    dst="${pair##*:}"
    cp "$WORK/$dst" "logs/$dst"
    ADDED+=("logs/$dst")
  done

  git add --force "${ADDED[@]}"
  git commit -m "$MESSAGE" || true

  # Push by explicit refspec so the step does not depend on the local branch
  # name matching the remote one.
  if git push origin "HEAD:refs/heads/${BRANCH}"; then
    echo "published to ${BRANCH}: ${ADDED[*]}"
    exit 0
  fi
  echo "push attempt ${attempt} failed; retrying"
done

echo "::warning::could not publish the log to ${BRANCH}"
exit 0
