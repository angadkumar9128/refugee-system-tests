# REFUGEE-SYSTEM QA Automation Workspace

Independent, reusable QA automation for the seven repositories in the [REFUGEE-SYSTEM GitHub organization](https://github.com/REFUGEE-SYSTEM). The application source checkouts live locally under `repositories/` and are deliberately excluded from this repository; this repo stores the test framework, QA scripts, synthetic fixtures, documentation and synchronization workflow.

## Upstream repository branches

| Upstream repository | Branch |
|---|---|
| REFUGEE_PBMS | `develop` |
| Refugee-Registry | `develop` |
| Refugee-G2P-Bridge | `develop` |
| Refugee-SPAR | `develop` |
| Refugee-Dashboard | `develop` |
| Staff-Portal-Hub | `develop` |
| CI-CD-Monitor | `main` |

## Local workspace

Expected WSL location: `/home/kumar/REFUGEE-SYSTEM`.

- `repositories/` — seven separate source Git checkouts (not committed here)
- `qa/playwright/` — TypeScript Playwright UI, smoke and API tests
- `qa/api/`, `qa/integration/`, `qa/contract/`, `qa/security/`, `qa/performance/` — test layers
- `qa/fixtures/`, `qa/test-data/` — synthetic test data and fixtures
- `tooling/scripts/` — repeatable local QA and source synchronization
- `docs/` — architecture, local setup and QA strategy
- `.github/workflows/` — daily source synchronization workflow

## Install and run QA

```bash
cd /home/kumar/REFUGEE-SYSTEM
python3 -m venv .venv
source .venv/bin/activate
pip install -r qa/api/requirements.txt
cd qa/playwright
npm ci
npx playwright install chromium
```

Configure local endpoints in the ignored root `.env` or `qa/playwright/.env`; start the source application stacks using each upstream repository's current README and scripts.

```bash
cd /home/kumar/REFUGEE-SYSTEM
make audit
make test-python
make test-playwright
```

See [docs/setup/LOCAL_SETUP.md](docs/setup/LOCAL_SETUP.md) for the service dependency order and current endpoints.

## Daily upstream synchronization

The workflow `.github/workflows/daily-upstream-sync.yml` is scheduled for **10:30 AM India Standard Time** (05:00 UTC) and can also be started manually.

It runs on a self-hosted GitHub Actions runner labelled `wsl` on the WSL computer. This is necessary because GitHub-hosted runners cannot write directly to your local WSL filesystem. The computer and runner must be online at the scheduled time; GitHub may delay scheduled workflows during periods of high load.

The sync script fetches each repository and uses fast-forward-only updates. It preserves local tracked/untracked changes with a temporary stash and reapplies them after the pull. If a rebase/fast-forward or stash reapply cannot be completed safely, that repository is reported as an error rather than force-reset.

## Safety and scope

- This repository does not vendor or mirror application source repositories.
- Source repositories remain independent Git checkouts under the local `repositories/` directory.
- Local `.env` files, secrets, virtual environments, Node modules, reports and browser artifacts are excluded.
- Use synthetic beneficiaries and the local Example Bank simulator only.
- The workflow only reads the upstream repositories and updates local working copies; it does not push changes to the upstream organization.
- Do not use destructive Docker volume resets as routine troubleshooting.
