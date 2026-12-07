#!/usr/bin/env bash
set -euo pipefail
ROOT=/home/kumar/REFUGEE-SYSTEM
cd "$ROOT/qa/playwright"
exec npx playwright test "$@"
