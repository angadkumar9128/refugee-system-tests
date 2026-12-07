#!/usr/bin/env bash
set -euo pipefail
cd /home/kumar/REFUGEE-SYSTEM
printf '%s\n' '=== Docker images relevant to PBMS ==='
docker image ls --format '{{.Repository}}:{{.Tag}} {{.ID}}' | grep -E 'openg2p-pbms-core|postgres|redis' || true
printf '%s\n' '=== Host listeners on PBMS ports ==='
ss -lntp | grep -E ':(8369|8350|5635|6581)\\b' || true
printf '%s\n' '=== Docker containers (preserve all existing) ==='
docker ps -a --format 'table {{.Names}}\\t{{.Status}}\\t{{.Ports}}'
printf '%s\n' '=== PBMS Compose config validation ==='
cd repositories/REFUGEE_PBMS
docker compose config --quiet
printf '%s\n' 'PBMS_COMPOSE_CONFIG_VALID'
