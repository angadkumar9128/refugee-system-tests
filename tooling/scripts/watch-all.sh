#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
REPOS_DIR="$ROOT_DIR/repositories"

if ! command -v docker >/dev/null 2>&1; then
  echo "ERROR: docker is not available in this WSL shell."
  exit 1
fi
if ! docker compose version >/dev/null 2>&1; then
  echo "ERROR: Docker Compose v2+ is required."
  exit 1
fi

declare -a WATCH_PIDS=()

cleanup() {
  echo
  echo "Stopping Compose Watch processes (containers and data volumes are not removed)..."
  for pid in "${WATCH_PIDS[@]:-}"; do
    kill "$pid" 2>/dev/null || true
  done
  for pid in "${WATCH_PIDS[@]:-}"; do
    wait "$pid" 2>/dev/null || true
  done
}
trap cleanup EXIT INT TERM

start_watch() {
  local repo="$1"
  local dir="$REPOS_DIR/$repo"
  local -a compose_files=(-f docker-compose.yml)

  if [[ ! -f "$dir/docker-compose.yml" ]]; then
    echo "SKIP: $repo has no docker-compose.yml"
    return
  fi

  if [[ -f "$dir/docker-compose.override.yml" ]]; then
    compose_files+=(-f docker-compose.override.yml)
  fi
  if [[ -f "$dir/compose.watch.yaml" ]]; then
    compose_files+=(-f compose.watch.yaml)
  else
    echo "SKIP: $repo has no compose.watch.yaml"
    return
  fi

  echo "Starting watcher: $repo"
  (
    cd "$dir"
    docker compose "${compose_files[@]}" watch --no-up
  ) &
  WATCH_PIDS+=("$!")
}

echo "Refugee System - Docker Compose Watch"
echo "Repository branch policy: application repositories use develop."
echo "Watchers rebuild only services whose configured source paths change."
echo "No database/Redis/MinIO volumes are deleted by this script."
echo

start_watch "Refugee-Registry"
start_watch "Refugee-SPAR"
start_watch "Refugee-G2P-Bridge"
start_watch "REFUGEE_PBMS"
start_watch "Refugee-Dashboard"

echo "Starting PBMS Odoo addon watcher (bind-mounted source tree)..."
python3 "$ROOT_DIR/tooling/scripts/watch-pbms-odoo-addons.py" &
WATCH_PIDS+=("$!")

if [[ "${#WATCH_PIDS[@]}" -eq 0 ]]; then
  echo "ERROR: No Compose Watch targets were started."
  exit 1
fi

echo
echo "All configured watchers started. Keep this terminal open."
echo "Press Ctrl+C to stop watching. Existing containers will remain running."
set +e
wait -n "${WATCH_PIDS[@]}"
status=$?
set -e
echo "A Compose Watch process exited (status: $status). Shutting down the watcher group."
exit "$status"
