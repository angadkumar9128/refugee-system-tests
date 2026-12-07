#!/usr/bin/env bash
set -euo pipefail
ROOT="/home/kumar/REFUGEE-SYSTEM"
REPOS="$ROOT/repositories"
mkdir -p "$REPOS"
cd "$REPOS"
clone_repo() {
  local repo="$1" branch="$2"
  if [ -d "$repo/.git" ]; then
    echo "SKIP existing checkout: $repo"
  elif [ -e "$repo" ]; then
    echo "ERROR: $repo exists but is not a Git checkout; preserving it" >&2
    return 3
  else
    echo "CLONING $repo ($branch)"
    git clone --branch "$branch" --single-branch "https://github.com/REFUGEE-SYSTEM/$repo.git"
  fi
}
clone_repo REFUGEE_PBMS develop
clone_repo Refugee-Registry main
clone_repo Refugee-G2P-Bridge main
clone_repo Refugee-SPAR main
clone_repo Refugee-Dashboard main
clone_repo Staff-Portal-Hub main
clone_repo CI-CD-Monitor main
echo "CLONE_PHASE_COMPLETE"
