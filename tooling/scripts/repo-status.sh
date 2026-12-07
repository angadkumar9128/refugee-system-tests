#!/usr/bin/env bash
set -euo pipefail
ROOT=/home/kumar/REFUGEE-SYSTEM
for repo in "$ROOT"/repositories/*; do
  [ -d "$repo/.git" ] || continue
  printf '\n===== %s =====\n' "$(basename "$repo")"
  git -C "$repo" status --short --branch
  printf 'HEAD: '
  git -C "$repo" rev-parse --short HEAD
done
