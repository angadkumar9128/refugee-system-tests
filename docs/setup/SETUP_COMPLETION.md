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

## QA test repository published

The workspace test framework was initialized as a Git repository and pushed to `https://github.com/angadkumar9128/refugee-system-tests` on `main`.

- Initial commit: `672e17b`
- Follow-up workflow compatibility commit: `ea6f7df`
- 32 files published (QA tests, scripts, docs, fixtures, config and workflow).
- Upstream application checkouts under local `repositories/` are excluded. No nested source Git repositories, local credentials, virtual environments, Node modules or generated reports/artifacts were pushed.

## Daily synchronization workflow

Workflow: `.github/workflows/daily-upstream-sync.yml`.

- Schedule: `0 5 * * *` UTC = 10:30 AM Asia/Kolkata.
- Trigger: schedule and manual `workflow_dispatch`.
- Runner: self-hosted Linux x64 runner `DESKTOP-G7QHNS6-WSL`, labels `self-hosted, Linux, X64, wsl, ubuntu-24.04`.
- Runner installed under `/home/kumar/actions-runner`.
- Windows Task Scheduler task `REFUGEE-SYSTEM GitHub Runner` starts the runner at Windows logon and daily at 10:25 AM local time. It is interactive-only; the Windows user must be logged in. Wake-to-run and start-when-available are enabled.
- Runner was verified online in GitHub.
- Two manual workflow-dispatch runs completed successfully. The second run used `actions/checkout@v5` and completed without the previous Node 20 deprecation warning.
- The workflow syncs only local source checkouts and never pushes to the upstream organization.

The sync script uses fast-forward-only merges and temporarily stashes/reapplies local changes. If a branch or conflict cannot be safely updated, it reports an error rather than force-resetting.

## Validation

- Workspace Python QA: 3 passed after the source updates and sync-script addition.
- Manual `make sync-upstream`: all seven repositories synchronized; the local Bridge patch was stashed and restored successfully.
- GitHub Actions workflow dispatch: two successful runs; the latest run completed the checkout, workspace verification and all-seven-repository sync steps.
- Git diff whitespace check and staged credential-pattern scan passed before push.

## Runtime caveat

After the source pulls, an attempt to run the updated PBMS `scripts/up.sh` could not proceed because the Docker CLI was unavailable inside Ubuntu-24.04 WSL. Windows inspection also found Docker Desktop's backend process/service not running. Therefore the latest PBMS/Bridge source updates have been pulled, but their containers have not yet been rebuilt or retested against the updated source. Start Docker Desktop and ensure Ubuntu-24.04 WSL integration is enabled before running the updated application stacks and Playwright suite.

## Notable upstream updates

- PBMS added process monitoring, its monitoring helper/controller/UI refresh, additional unit tests, Uganda master-data seeding and related setup changes. Its previous `scripts/smoke-test.sh` and `scripts/status.sh` were removed upstream; workspace Makefile targets were updated not to call these removed paths.
- Registry consolidated demo refugees into `docker/db-seed/load_sample_data.py` and removed the old demo seeding scripts.
- Bridge added the Refugee Geo Resolver, its tests, in-kind worker/beat configuration and read-only access grant/revoke scripts.
- Staff Portal Hub added automatic Keycloak SSO provisioning, role alignment, updated Home page/theme and browser test changes.
