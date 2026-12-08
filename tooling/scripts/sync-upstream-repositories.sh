#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="${REFUGEE_SYSTEM_WORKSPACE:-/home/kumar/REFUGEE-SYSTEM}"
if [[ ! -d "$ROOT/repositories" ]]; then
  echo "[sync] Workspace not found: $ROOT" >&2
  exit 2
fi

# Keep the order stable so logs and deployment decisions are reproducible.
REPOSITORIES=(
  Refugee-Registry
  Refugee-SPAR
  REFUGEE_PBMS
  Refugee-G2P-Bridge
  Refugee-Dashboard
  Staff-Portal-Hub
  CI-CD-Monitor
)

branch_for() {
  case "$1" in
    CI-CD-Monitor) printf 'main' ;;
    *) printf 'develop' ;;
  esac
}

failures=0
changed_repos=()

for name in "${REPOSITORIES[@]}"; do
  repo="$ROOT/repositories/$name"
  branch="$(branch_for "$name")"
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
    echo "[sync] Preserving local modifications and untracked files in a temporary Git stash."
    git -C "$repo" stash push --include-untracked -m "automatic-upstream-sync-$(date -u +%Y%m%dT%H%M%SZ)"
    stash_ref="$(git -C "$repo" stash list -1 --format='%gd')"
  fi

  # Fetch only the branch this workspace is supposed to track. A plain
  # 'git fetch origin' follows every configured refspec and previously
  # stalled while processing an unrelated branch in Staff-Portal-Hub.
  fetch_ok=0
  for attempt in 1 2; do
    echo "[sync] Fetching origin/$branch (attempt $attempt/2; 60-second limit)."
    if GIT_TERMINAL_PROMPT=0 GCM_INTERACTIVE=Never timeout --signal=TERM --kill-after=10s 60s \
      git -C "$repo" \
        -c credential.interactive=never \
        -c http.lowSpeedLimit=1000 \
        -c http.lowSpeedTime=30 \
        fetch --prune --no-recurse-submodules origin \
        "+refs/heads/$branch:refs/remotes/origin/$branch"; then
      fetch_ok=1
      break
    fi
    if (( attempt < 2 )); then
      echo "[sync] Fetch attempt failed; retrying once after 5 seconds." >&2
      sleep 5
    fi
  done

  if (( fetch_ok == 0 )); then
    echo "[sync] ERROR: fetch failed or timed out for $name/$branch." >&2
    if [[ -n "$stash_ref" ]]; then
      if ! git -C "$repo" stash pop "$stash_ref"; then
        echo "[sync] ERROR: local stash $stash_ref could not be reapplied; it has been retained." >&2
      fi
    fi
    failures=$((failures + 1))
    continue
  fi

  if ! git -C "$repo" merge --ff-only "refs/remotes/origin/$branch"; then
    echo "[sync] ERROR: fast-forward failed for $name; local history was not rewritten." >&2
    if [[ -n "$stash_ref" ]]; then
      if ! git -C "$repo" stash pop "$stash_ref"; then
        echo "[sync] ERROR: local stash $stash_ref could not be reapplied; it has been retained." >&2
      fi
    fi
    failures=$((failures + 1))
    continue
  fi

  if [[ -n "$stash_ref" ]]; then
    if ! git -C "$repo" stash pop "$stash_ref"; then
      echo "[sync] ERROR: could not reapply local changes for $name. The stash is retained; resolve conflicts before deploying." >&2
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
  echo "[sync] Completed with $failures repository error(s). No deployment should run." >&2
  exit 1
fi

changed_csv="$(IFS=,; printf '%s' "${changed_repos[*]}")"
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  printf 'changed_repositories=%s\n' "$changed_csv" >> "$GITHUB_OUTPUT"
fi

echo
echo "[sync] All seven repositories are synchronized."
echo "[sync] Changed repositories: ${changed_csv:-none}"
