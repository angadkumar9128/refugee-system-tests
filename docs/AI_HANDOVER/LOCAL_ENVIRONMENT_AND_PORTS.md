# Local Environment, URLs, Ports, Databases and Test Accounts

Last observed: 2026-12-11. URLs are local loopback endpoints unless noted.

## Machine and workspace

- Windows machine: DESKTOP-G7QHNS6
- WSL distribution: Ubuntu 24.04
- WSL workspace: /home/kumar/REFUGEE-SYSTEM
- Explorer path: \\wsl.localhost\Ubuntu-24.04\home\kumar\REFUGEE-SYSTEM
- Docker context previously used: desktop-linux
- Previously reported Docker CLI 29.4.3 and Compose v5.1.3; verify current versions.
- Laptop context from prior discussion: Windows 11, Intel Core i7 8th generation, 16 GB RAM.
- Remote Desktop Commander device ID (may change): 05fad3c1-41b4-42fc-bac2-e14a1c650105.

## Application endpoints

| Service | Local URL | Host port | Notes |
|---|---|---:|---|
| Registry Staff UI | http://localhost:3150/en | 3150 | Docker UI |
| Registry Staff API | http://localhost:8271/docs | 8271 | OpenAPI |
| Registry Master Data API | http://localhost:8249/docs | 8249 | OpenAPI |
| Registry IAM Staff API | http://localhost:8220 | 8220 | Health routes vary |
| Registry AWE | http://localhost:8230/v1/awe/health | 8230 | AWE health |
| Registry ID Generator | http://localhost:8240/v1/idgenerator/health | 8240 | ID generator health |
| Keycloak refugee realm | http://localhost:8280/realms/refugee | 8280 | OIDC realm |
| PBMS Odoo | http://localhost:8369/web/login | 8369 | Container 8069 |
| PBMS Staff API | http://localhost:8350/docs | 8350 | OpenAPI |
| SPAR Mapper API | http://localhost:8390/docs | 8390 | OpenAPI |
| SPAR Beneficiary API | http://localhost:8391/docs | 8391 | OpenAPI |
| G2P Bridge Partner API | http://localhost:8395/docs | 8395 | OpenAPI |
| Example Bank simulator API | http://localhost:8396/docs | 8396 | OpenAPI |
| Dashboard API | http://localhost:8480 | 8480 | Backend |
| Registry Dashboard UI | http://localhost:8481 | 8481 | UI |
| PBMS Dashboard UI | http://localhost:8482 | 8482 | UI |
| Bridge Dashboard UI | http://localhost:8483 | 8483 | UI |
| Staff Portal Hub | http://localhost:5173 | 5173 | Standalone Vite dev server |
| Superset | http://localhost:8088 | 8088 | Historical only; not seen in 2026-12-11 Docker listing |

## Database/cache host ports seen in Docker

| Component | Host port | Container port | Database/cache |
|---|---:|---:|---|
| PBMS PostgreSQL | 5635 | 5432 | PBMS databases |
| PBMS Redis | 6581 | 6379 | PBMS cache/queue |
| SPAR PostgreSQL | 5735 | 5432 | spardb |
| Bridge PostgreSQL | 5736 | 5432 | Bridge and Example Bank DBs |
| Bridge Redis | 6681 | 6379 | Bridge queue/cache |

Registry PostgreSQL, Registry Redis and MinIO did not expose host mappings in the 2026-12-11 container listing. Connect through the appropriate Docker network/service; do not guess host ports.

## Database names

- Registry: refugee_registry_db
- Registry Master Data: refugee_master_data_db
- Registry IAM: iam_staff
- PBMS: pbmsdb, bgtaskdb
- SPAR: spardb
- Bridge: g2pbridgedb
- Example Bank: examplebankdb
- Superset (historical): supersetdb

Verify active Compose files and container environment before SQL/migrations; names and mappings can change upstream.

## Credentials and login notes

Never store actual passwords, tokens, client secrets or .env values in this file or committed QA reports.

- PBMS Odoo username: admin. Current setup guide says retrieve generated password locally from repositories/REFUGEE_PBMS/.env. A prior manual session used admin/admin; historical only, do not assume current password.
- Registry smoke-test account named staff was rejected by Keycloak with invalid_grant / Invalid user credentials in the 2026-12-09 QA run. Logs also showed user_not_found for username staffstaff. Verify actual account, realm, client and password with administrator; do not assume account works.
- Staff Portal Hub uses Keycloak/OIDC SSO. Use approved local test account and local secret source; no password documented here.
- Keycloak realm: refugee, base http://localhost:8280.
- Local secrets are stored in ignored .env files inside source repositories. Root .gitignore excludes **/.env and **/.env.* while allowing .env.example.

## Runtime health snapshot — 2026-12-11

Containers were up approximately 22 hours.

Healthy:
- Registry Staff UI, Staff API, Master Data API, IAM Staff API, Keycloak, Celery beat.
- PBMS Odoo, PBMS Staff API, PBMS PostgreSQL, PBMS Redis.
- SPAR Mapper API, SPAR Beneficiary API, SPAR PostgreSQL.
- Bridge Partner API, Example Bank API, Bridge PostgreSQL, Bridge Redis.
- Dashboard API and Registry/PBMS/Bridge dashboard UIs.

Not healthy / health not green:
- Registry Celery worker: unhealthy.
- Registry AWE: unhealthy.
- Registry ID Generator: unhealthy.
- Bridge/PBMS Celery worker and beat containers were running but Docker showed no health status.
- Superset and Staff Portal Hub were not in Docker listing. Staff Portal Hub is normally a host-run Vite process.

This is a dated observation. Re-run docker ps and repository status scripts before acting.


## Runtime verification — 2026-12-30

- Docker Desktop context is `default`; Docker Engine reports version 29.10.1.
- All application containers across Registry, PBMS, SPAR, G2P Bridge and Refugee Dashboard were running. Every container that defines a health check reported healthy. Celery worker/beat and Registry program-sync containers were running without a health status.
- HTTP checks: Registry Staff UI `/en` returned 200; PBMS Odoo `/web/login` returned 302 (login redirect); PBMS Staff API `/openapi.json` returned 200; SPAR Mapper `/openapi.json` returned 200; G2P Bridge `/openapi.json` returned 200; Staff Portal Hub `/` returned 200.
- Dashboard API root `/` returned 404; its Docker container was healthy. The root route is not treated as a health endpoint; use the dashboard API's documented health route for an HTTP-level check.
- Staff Portal Hub Vite server was started at `http://127.0.0.1:5173/`; its startup hook confirmed the `portal-hub` Keycloak client was ready without creating users or changing role mappings.
- Upstream fetch found no new commits on the six application `develop` branches. No application image rebuild was needed; existing healthy containers were left running.
