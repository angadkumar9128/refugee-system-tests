# REFUGEE-SYSTEM QA Automation Workspace

Independent, reusable QA automation for the seven repositories in the [REFUGEE-SYSTEM GitHub organization](https://github.com/REFUGEE-SYSTEM). The application source checkouts live locally under `repositories/` and are deliberately excluded from this repository; this repo stores the test framework, QA scripts, synthetic fixtures, documentation and synchronization/deployment workflows.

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
- `tooling/scripts/` — repeatable local QA, source synchronization and changed-service deployment
- `docs/` — architecture, local setup and QA strategy
- `.github/workflows/` — scheduled source synchronization and local deployment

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

## Daily upstream synchronization and automatic deployment

The workflow `.github/workflows/daily-upstream-sync.yml` is scheduled for **10:30 AM India Standard Time** (05:00 UTC) and can also be started manually. Manual dispatch supports `force_deploy` and a comma-separated `deploy_repositories` input, so a failed deployment can be retried even when the upstream sync has already completed and reports no new commits.

It runs on a self-hosted GitHub Actions runner labelled `wsl` on the WSL computer. This is necessary because GitHub-hosted runners cannot write directly to your local WSL filesystem. The computer and runner must be online at the scheduled time; GitHub may delay scheduled workflows during periods of high load.

The workflow:
1. Fetches all seven repositories and fast-forwards only the configured branch (`develop`, except CI-CD-Monitor's `main`).
2. Preserves local tracked/untracked changes with a temporary stash and reapplies them after the pull. A conflict stops the workflow safely; it never force-resets a source checkout.
3. Detects which repositories actually received new commits.
4. Rebuilds/restarts only the affected local application stacks, in dependency order, using each repository's own `scripts/up.sh`. Before a PBMS rebuild, `tooling/scripts/prepare-pbms-keycloak-env.py` replaces PBMS's stock `admin/admin` Keycloak placeholders with the shared Registry administrator credentials; explicit custom PBMS credentials are preserved. The helper never prints passwords and keeps the PBMS `.env` restricted to mode `0600`.
5. Builds and lints Staff-Portal-Hub with npm when that repository changes. CI-CD-Monitor is reporting/workflow-only and has no local application container.

Dependency mapping:
- PBMS changes -> PBMS, Bridge and dashboards
- Registry changes -> Registry, Bridge and dashboards
- SPAR changes -> SPAR, Bridge and dashboards
- Bridge changes -> Bridge and dashboards
- Dashboard changes -> dashboards
- Staff Portal Hub changes -> npm build/lint and Keycloak SSO provisioning
- CI-CD-Monitor changes -> no local application rebuild

The Registry automated update sets `LOAD_SAMPLE_DATA=false` to avoid inserting another demo dataset. Database volumes and local `.env` files are preserved. Compose health checks must pass for each selected stack's `up.sh` command to succeed.

**This is daily automation after the scheduled/manual upstream sync, not an instant GitHub push webhook.** Use `workflow_dispatch` for an immediate sync and deployment. If the computer is off or the self-hosted runner is offline, the job waits until the runner becomes available.

## Safety and scope

- This repository does not vendor or mirror application source repositories.
- Source repositories remain independent Git checkouts under the local `repositories/` directory.
- Local `.env` files, secrets, virtual environments, Node modules, reports and browser artifacts are excluded.
- Use synthetic beneficiaries and the local Example Bank simulator only.
- The workflow updates local working copies and rebuilds local services; it does not push changes to the upstream organization.
- Do not use destructive Docker volume resets as routine troubleshooting.

---

## AI handover / continuation context

For a new ChatGPT conversation or after context loss, begin with
[docs/AI_HANDOVER/START_HERE.md](docs/AI_HANDOVER/START_HERE.md). Read the
other files in docs/AI_HANDOVER/ for architecture, repositories, local ports,
databases, operational commands, safety rules, QA progress and open issues.
These notes are a dated snapshot; verify live state before making changes.
