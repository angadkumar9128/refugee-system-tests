#!/usr/bin/env bash
set -euo pipefail
ROOT=/home/kumar/REFUGEE-SYSTEM
cd "$ROOT"
python3.11 -m venv .venv
.venv/bin/python -m pip install --upgrade pip
.venv/bin/python -m pip install -r qa/api/requirements.txt
source "$HOME/.nvm/nvm.sh"
nvm install 24
nvm alias default 24
nvm use 24
cd "$ROOT/qa/playwright"
npm install
printf '\n=== TOOLCHAIN VERSIONS ===\n'
. "$HOME/.nvm/nvm.sh"
node --version
npm --version
"$ROOT/.venv/bin/python" --version
