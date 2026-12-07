# Local setup and operating guide

## Workspace and branch policy

Workspace: `/home/kumar/REFUGEE-SYSTEM` in WSL2 Ubuntu 24.04.

Six application repositories use `develop`: REFUGEE_PBMS, Refugee-Registry, Refugee-G2P-Bridge, Refugee-SPAR, Refugee-Dashboard and Staff-Portal-Hub. CI-CD-Monitor alone uses `main`.

The source repositories are separate Git checkouts under `repositories/`. They are intentionally excluded from the `refugee-system-tests` Git repository; only QA code, scripts and documentation are published there.

## Synchronize source repositories manually

```bash
cd /home/kumar/REFUGEE-SYSTEM
make sync-upstream
```

The script fetches and fast-forwards each expected branch. Local modifications are stashed temporarily and reapplied after a successful update. If a local change conflicts with newly pulled upstream content, the stash is retained and the script reports an error. Do not use force reset to resolve it.

## Start the application stacks

Use each repository's current README and scripts. Start in dependency order:

```bash
cd /home/kumar/REFUGEE-SYSTEM/repositories/Refugee-Registry
./scripts/up.sh

cd ../Refugee-SPAR
./scripts/up.sh
SEED_FROM_FIXTURE=true ./scripts/seed-demo.sh

cd ../REFUGEE_PBMS
./scripts/up.sh
./scripts/seed-programs.sh

cd ../Refugee-G2P-Bridge
./scripts/up.sh
./scripts/seed-demo.sh

cd ../Refugee-Dashboard
./scripts/up.sh

cd ../Staff-Portal-Hub/Portal_hub
npm ci
npm run dev -- --host 127.0.0.1 --port 5173
```

These commands are the upstream projects' current entry points. Always check the current README before running database migrations or seed/reset commands after a source update.

## Main local endpoints

| Service | Endpoint |
|---|---|
| Registry Staff UI | http://127.0.0.1:3150/en |
| Registry Staff API | http://127.0.0.1:8271/docs |
| Registry Master Data API | http://127.0.0.1:8249/docs |
| Registry IAM API | http://127.0.0.1:8220 |
| AWE health | http://127.0.0.1:8230/v1/awe/health |
| ID Generator health | http://127.0.0.1:8240/v1/idgenerator/health |
| Keycloak realm | http://127.0.0.1:8280/realms/refugee |
| SPAR Mapper API | http://127.0.0.1:8390/docs |
| SPAR Beneficiary API | http://127.0.0.1:8391/docs |
| Bridge Partner API | http://127.0.0.1:8395/docs |
| Example Bank simulator | http://127.0.0.1:8396/docs |
| PBMS Odoo | http://127.0.0.1:8369/web/login |
| PBMS Staff API | http://127.0.0.1:8350/docs |
| Dashboard API | http://127.0.0.1:8480 |
| Registry / PBMS / Bridge dashboards | http://127.0.0.1:8481 / :8482 / :8483 |
| Staff Portal Hub | http://127.0.0.1:5173 |

## Run workspace QA

```bash
cd /home/kumar/REFUGEE-SYSTEM
make audit
make test-python
make test-playwright
```

For Staff Portal Hub:

```bash
cd repositories/Staff-Portal-Hub/Portal_hub
npm ci
npm run build
npm run lint
```

The Playwright configuration uses one local worker and a 120-second test timeout because parallel browser runs overloaded the full local stack. UI and API tests read endpoint and credentials from ignored environment files; never put passwords in test source.

## Daily synchronization and changed-service deployment

Workflow: `.github/workflows/daily-upstream-sync.yml` in `angadkumar9128/refugee-system-tests`.

Schedule: 05:00 UTC = 10:30 AM Asia/Kolkata. It runs on a self-hosted runner labelled `wsl` on this computer, because only a self-hosted runner can update the local WSL checkouts. Keep the computer awake and connected at that time. GitHub can delay scheduled jobs, so use `workflow_dispatch` for an immediate sync/deployment when needed.

After synchronization, the workflow detects changed repositories and runs `tooling/scripts/deploy-changed-repositories.sh`. It rebuilds only the related stacks using their repository-specific `scripts/up.sh` commands. Dependency order is Registry, SPAR, PBMS, Bridge and Dashboard. Staff Portal Hub is built/linted with npm and its Keycloak client/roles/users are reconciled; it is a Vite app, not a Docker service. CI-CD-Monitor is workflow/reporting-only and has no local container.

The deploy mapping intentionally rebuilds dependent consumers: Registry/PBMS/SPAR/Bridge changes also refresh Bridge and/or the dashboards where needed. Registry updates set `LOAD_SAMPLE_DATA=false` so an automated code refresh does not insert another demo dataset. Docker named volumes and local `.env` files are preserved. Each repository's Compose health checks must pass before the workflow reports success.

This automation runs after the **daily or manually dispatched sync**; it does not react instantly to every upstream push. It never pushes commits to the organization repositories. If sync or stash restoration fails, deployment is skipped. If deployment fails, inspect the failed workflow step and the corresponding repository logs before retrying.

The runner is installed under `/home/kumar/actions-runner`. Windows Task Scheduler task `REFUGEE-SYSTEM GitHub Runner` starts it at Windows logon and daily at 10:25 AM. The task is interactive-only, so the Windows user must be logged in; Wake-to-run and start-when-available are enabled. If the computer is fully powered off, the job can run only after the computer is started and the user logs in.

## Credentials and safe operation

- Keep credentials in ignored `.env` files (mode 600).
- PBMS Odoo username is `admin`; retrieve its generated password locally from `repositories/REFUGEE_PBMS/.env`.
- Use synthetic beneficiary records and the local Example Bank simulator only.
- Local PBMS and Registry compose overrides are excluded through each repository's `.git/info/exclude`.
- Do not run `docker compose down -v`, volume pruning or reset scripts as routine troubleshooting.
- Use each repository's documented `down.sh` to stop services while preserving volumes.

---
