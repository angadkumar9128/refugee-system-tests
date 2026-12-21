#!/usr/bin/env python3
"""Restart PBMS Odoo after changes to its existing bind-mounted addon tree."""
from pathlib import Path
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[2]
PBMS = ROOT / "repositories" / "REFUGEE_PBMS"
ADDONS = PBMS / "odoo-addons"
POLL_SECONDS = 1.0
DEBOUNCE_SECONDS = 2.0


def snapshot():
    state = {}
    for path in ADDONS.rglob("*"):
        if not path.is_file():
            continue
        if "__pycache__" in path.parts or path.suffix in {".pyc", ".swp", ".tmp"}:
            continue
        try:
            stat = path.stat()
            state[str(path.relative_to(ADDONS))] = (stat.st_mtime_ns, stat.st_size)
        except FileNotFoundError:
            continue
    return state


def main():
    if not ADDONS.is_dir():
        print(f"ERROR: addon directory not found: {ADDONS}", flush=True)
        return 1

    previous = snapshot()
    print(f"Watching PBMS Odoo addons: {ADDONS}", flush=True)
    print("Addon files are bind-mounted; changes trigger an Odoo container restart (not an image rebuild).", flush=True)

    while True:
        time.sleep(POLL_SECONDS)
        current = snapshot()
        if current == previous:
            continue

        time.sleep(DEBOUNCE_SECONDS)
        stable = snapshot()
        if stable == previous:
            continue

        print("PBMS Odoo addon change detected; restarting pbms-odoo...", flush=True)
        try:
            subprocess.run(
                [
                    "docker", "compose",
                    "-f", "docker-compose.yml",
                    "-f", "docker-compose.override.yml",
                    "restart", "pbms-odoo",
                ],
                cwd=PBMS,
                check=True,
            )
            print("PBMS Odoo restart command completed.", flush=True)
        except subprocess.CalledProcessError as exc:
            print(f"ERROR: PBMS Odoo restart failed (exit {exc.returncode}).", file=sys.stderr, flush=True)
        previous = stable


if __name__ == "__main__":
    raise SystemExit(main())
