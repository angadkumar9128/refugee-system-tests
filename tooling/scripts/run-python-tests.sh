#!/usr/bin/env bash
set -euo pipefail
ROOT=/home/kumar/REFUGEE-SYSTEM
cd "$ROOT"
exec .venv/bin/python -m pytest -c pytest.ini qa/api/tests qa/integration qa/contract "$@"
