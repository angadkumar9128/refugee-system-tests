# Setup and synchronization completion report

Last refreshed: 2026-12-07

## GitHub source synchronization

All seven repositories were fetched and fast-forwarded from the live REFUGEE-SYSTEM organization.

| Repository | Branch | Result |
|---|---|---|
| REFUGEE_PBMS | develop | Pulled 18 commits; HEAD 1f129d0 |
| Refugee-Registry | develop | Pulled 1 commit; HEAD 2ef94ac |
| Refugee-G2P-Bridge | develop | Pulled 4 commits; HEAD 181ef12 |
| Refugee-SPAR | develop | Already up to date; HEAD f60a69c |
| Refugee-Dashboard | develop | Already up to date; HEAD ccb58fc |
| Staff-Portal-Hub | develop | Pulled 3 commits; HEAD 92281e2 |
| CI-CD-Monitor | main | Already up to date; HEAD 2de2117 |

The Bridge repository has an intentional local modification in `vendor/bridge/core/celery-workers/src/openg2p_g2p_bridge_celery_workers/tasks/mapper_resolution_task.py`. The upstream Bridge changes did not touch that file, so the previous local idempotency fix was preserved across the fast-forward pull. It remains uncommitted and has not been pushed to the upstream project.

## Notable upstream updates

- PBMS added process monitoring, its monitoring helper/controller/UI refresh, additional unit tests, Uganda master-data seeding and related setup changes. Its previous `scripts/smoke-test.sh` and `scripts/status.sh` were removed upstream; workspace Makefile targets were updated not to call these removed scripts.
- Registry consolidated demo refugees into `docker/db-seed/load_sample_data.py` and removed the old demo seeding scripts.
- Bridge added the Refugee Geo Resolver, its tests, in-kind worker/beat configuration and read-only access grant/revoke scripts.
- Staff Portal Hub added automatic Keycloak SSO provisioning, role alignment, updated Home page/theme and browser test changes.

## Test repository scope

The target repository is `angadkumar9128/refugee-system-tests`. It stores the QA workspace, Playwright/Python tests, tooling, synthetic fixtures and docs. The seven upstream application checkouts under local `repositories/` are deliberately excluded to avoid nesting or duplicating their Git histories. Secrets, virtual environments, Node modules and generated reports/artifacts are excluded.

## Daily synchronization design

The scheduled GitHub Actions workflow uses cron `0 5 * * *` (05:00 UTC = 10:30 AM IST) and runs on a self-hosted runner labelled `wsl`. GitHub-hosted runners cannot write to the user's WSL filesystem. The local machine and runner must be online when the job is dispatched. The sync script uses fast-forward-only merges and temporarily stashes/reapplies local changes; conflicts stop the sync safely.

## Environment

WSL2 Ubuntu 24.04, Python 3.11, Node.js 24, npm, Docker/Compose, Playwright Chromium and GitHub CLI are installed. GitHub CLI is authenticated as the repository owner. The target GitHub repository exists, is empty and grants the authenticated account admin/push permissions.
