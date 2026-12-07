#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="${REFUGEE_SYSTEM_WORKSPACE:-/home/kumar/REFUGEE-SYSTEM}"
if [[ ! -d "$ROOT/repositories" ]]; then
  echo "[sync] Workspace not found: $ROOT" >&2
  exit 2
fi

declare -A BRANCHES=(
  [REFUGEE_PBMS]=develop
  [Refugee-Registry]=develop
  [Refugee-G2P-Bridge]=develop
  [Refugee-SPAR]=develop
  [Refugee-Dashboard]=develop
  [Staff-Portal-Hub]=develop
  [CI-CD-Monitor]=main
)

failures=0
changed_repos=()
for name in "${!BRANCHES[@]}"; do
  repo="$ROOT/repositories/$name"
  branch="${BRANCHES[$name]}"
  echo
  echo "========== $name ($branch) =========="

  if [[ ! -d "$repo/.git" ]]; then
    echo "[sync] ERROR: missing Git checkout: $repo" >&2
    failures=$((failures + 1))
    continue
  fi

  current="$(git -C "$repo" branch --show-current)"
  if [[ "$current" != "$branch" ]]; then
    echo "[sync] ERROR: expected branch '$branch', found '$current'; refusing to switch branches." >&2
    failures=$((failures + 1))
    continue
  fi

  before="$(git -C "$repo" rev-parse HEAD)"
  stash_ref=""
  if [[ -n "$(git -C "$repo" status --porcelain)" ]]; then
    echo "[sync] Preserving local modifications in a temporary Git stash."
    git -C "$repo" stash push --include-untracked -m "automatic-upstream-sync-$(date -u +%Y%m%dT%H%M%SZ)"
    stash_ref="$(git -C "$repo" stash list -1 --format='%gd')"
  fi

  if ! git -C "$repo" fetch --prune origin; then
    echo "[sync] ERROR: fetch failed for $name." >&2
    if [[ -n "$stash_ref" ]]; then git -C "$repo" stash pop "$stash_ref" || true; fi
    failures=$((failures + 1))
    continue
  fi

  if ! git -C "$repo" merge --ff-only "origin/$branch"; then
    echo "[sync] ERROR: fast-forward failed for $name; local history was not rewritten." >&2
    if [[ -n "$stash_ref" ]]; then git -C "$repo" stash pop "$stash_ref" || true; fi
    failures=$((failures + 1))
    continue
  fi

  if [[ -n "$stash_ref" ]]; then
    if ! git -C "$repo" stash pop "$stash_ref"; then
      echo "[sync] ERROR: could not reapply local changes for $name. The stash is retained; resolve it manually." >&2
      failures=$((failures + 1))
      continue
    fi
  fi

  after="$(git -C "$repo" rev-parse HEAD)"
  if [[ "$before" != "$after" ]]; then
    changed_repos+=("$name")
    echo "[sync] Upstream changes detected: $before -> $after"
  else
    echo "[sync] Already up to date."
  fi
  echo "[sync] Current HEAD: $(git -C "$repo" rev-parse --short HEAD)"
  git -C "$repo" status --short --branch
done

if (( failures > 0 )); then
  echo
  echo "[sync] Completed with $failures repository error(s). Review the output above." >&2
  exit 1
fi

changed_csv="$(IFS=,; printf '%s' "${changed_repos[*]}")"
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  printf 'changed_repositories=%s\n' "$changed_csv" >> "$GITHUB_OUTPUT"
fi

echo
echo "[sync] All seven repositories are synchronized."
echo "[sync] Changed repositories: ${changed_csv:-none}"
