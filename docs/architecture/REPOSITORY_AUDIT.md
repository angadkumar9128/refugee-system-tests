# Repository audit — current upstream source inventory

Audit refreshed: 2026-12-07. The seven repositories below were verified against the live REFUGEE-SYSTEM GitHub organization.

| Repository | Local branch | Latest pulled HEAD | Upstream branch |
|---|---|---:|---|
| REFUGEE_PBMS | develop | 1f129d0 | develop |
| Refugee-Registry | develop | 2ef94ac | develop |
| Refugee-G2P-Bridge | develop | 181ef12 | develop |
| Refugee-SPAR | develop | f60a69c | develop |
| Refugee-Dashboard | develop | ccb58fc | develop |
| Staff-Portal-Hub | develop | 92281e2 | develop |
| CI-CD-Monitor | main | 2de2117 | main |

## Recent upstream changes pulled

- PBMS: process-monitoring backend/helper/controller/UI, monitoring tests, Uganda master-data seed and setup changes. The upstream removed its old `scripts/smoke-test.sh` and `scripts/status.sh`; workspace automation must not call those deleted paths.
- Registry: demo seed data consolidated into `docker/db-seed/load_sample_data.py`; old demo seeding scripts removed.
- G2P Bridge: new Refugee Geo Resolver, in-kind worker/beat config, tests and DB read-only grant/revoke scripts.
- Staff Portal Hub: automatic Keycloak SSO client/role provisioning, Home page/theme updates and browser test changes.
- SPAR, Dashboard and CI-CD-Monitor: no new commits at this synchronization.

## Local-only Bridge patch

The local Bridge working tree still has the previously created, uncommitted idempotency fix in `vendor/bridge/core/celery-workers/src/openg2p_g2p_bridge_celery_workers/tasks/mapper_resolution_task.py`. The new upstream commits did not modify that path; the local change was preserved. It has not been committed or pushed upstream.

## QA workspace repository boundary

The `refugee-system-tests` repository contains QA code and documentation only. The seven source checkouts remain separate under local `repositories/` and are excluded from the test repository to avoid embedding Git repositories or duplicating upstream source.
