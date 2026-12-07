#!/usr/bin/env bash
set -euo pipefail
cd /home/kumar/REFUGEE-SYSTEM/repositories
for repo in */; do
  echo "===== $repo ====="
  git -C "$repo" status --short --branch
  git -C "$repo" rev-parse --short HEAD
  find "$repo" -maxdepth 3 -type f | grep -E '/(README[^/]*|package.json|pnpm-lock.yaml|yarn.lock|package-lock.json|pyproject.toml|requirements[^/]*.txt|Dockerfile|docker-compose.yaml|docker-compose.yml|compose.yaml|Makefile|.env.example|__manifest__.py)$' | head -50 || true
done
echo '===== PBMS compose/config candidates ====='
find REFUGEE_PBMS -maxdepth 4 -type f | grep -E '(compose.*.yaml|compose.*.yml|/.env.example|odoo.conf.example)$' || true
