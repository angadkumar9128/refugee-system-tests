# REFUGEE-SYSTEM — AI Project Handover

Last refreshed: 2026-12-11 (Asia/Kolkata)
Workspace: /home/kumar/REFUGEE-SYSTEM
Windows path: \\wsl.localhost\Ubuntu-24.04\home\kumar\REFUGEE-SYSTEM
GitHub organization: https://github.com/REFUGEE-SYSTEM
QA workspace: https://github.com/angadkumar9128/refugee-system-tests (root branch: main)

## For the next AI assistant

Read this file first, then every other file in this directory:
1. ARCHITECTURE_AND_REPOSITORIES.md
2. LOCAL_ENVIRONMENT_AND_PORTS.md
3. OPERATIONS_AND_SAFETY.md
4. QA_PROGRESS_AND_OPEN_ISSUES.md

Then inspect current Git status, Docker containers, active processes and source READMEs before acting. This is a dated handover, not a substitute for live verification.

## Non-negotiable project rules

- Six application repositories use the develop branch. CI-CD-Monitor alone uses main. Application main branches are not the working source.
- Never switch branches, reset, overwrite or discard user changes.
- User generally wants inspection, setup, QA and developer-ready defect reports. Do not modify application source unless explicitly asked.
- Preserve local .env files, database volumes, seeded records and uncommitted work.
- Never run docker compose down -v, docker volume prune, destructive reset scripts, git reset --hard or force-push as routine troubleshooting.
- Use synthetic data only. Never initiate a real bank transfer; use only the local Example Bank simulator.
- Do not weaken Keycloak, CSRF, RBAC or authentication to make tests pass.
- Never copy passwords, tokens, client secrets or .env contents into committed documentation. Refer to ignored local .env files.
- Do not expose real refugee/beneficiary PII in screenshots, bug reports, prompts or logs. Redact identifying fields.

## Project purpose

This workspace coordinates local development, integration and QA for REFUGEE-SYSTEM. Registry owns refugee intake and identity/lifecycle records. SPAR maintains beneficiary identity mappings. PBMS manages programmes, eligibility, enrolment, entitlements and payment cycles. G2P Bridge orchestrates payment delivery and integrates with SPAR and the Example Bank simulator. Dashboard services provide operational/analytics views. Staff Portal Hub is a separate staff-facing web app. CI-CD-Monitor reports upstream GitHub Actions health.

## Local workspace layout

- repositories/ — independent application Git checkouts, excluded from the root QA repo.
- qa/playwright/ — Playwright UI/API/module tests, fixtures, helpers, reporters and checklists.
- qa/api/ and qa/registry/ — API/domain validation and Registry QA notes.
- qa/test-data/ — synthetic fixtures.
- qa/reports/ and qa/artifacts/ — generated reports/evidence, generally ignored.
- tooling/scripts/ — audit, source sync, changed-service deployment and watch scripts.
- docs/ — setup, architecture, strategy and this handover.
- .github/workflows/ — daily/manual source sync and deployment automation.
- backups/ — local backup materials; inspect before changing.

## Repository inventory and branches

Current local repositories directory:
- Refugee-Registry — develop
- Refugee-SPAR — develop
- Refugee-G2P-Bridge — develop
- REFUGEE_PBMS — develop
- Refugee-Dashboard — develop
- Staff-Portal-Hub — develop
- CI-CD-Monitor — main

Superset-Dashboard was mentioned in earlier inventory but was not present as a local checkout on 2026-12-11. Verify whether it is served by the dashboard stack or needs a separate checkout; do not assume it exists locally.

## Runtime snapshot — 2026-12-11

Docker showed Registry, SPAR, Bridge, PBMS and Refugee Dashboard containers running. Exceptions:
- Registry Celery worker: unhealthy
- Registry AWE: unhealthy
- Registry ID Generator: unhealthy

Healthy: Registry Staff UI/API, Master Data API, IAM Staff API, Keycloak and Celery beat; PBMS Odoo, Staff API, PostgreSQL and Redis; SPAR mapper/beneficiary APIs and PostgreSQL; Bridge Partner API, Example Bank API, PostgreSQL and Redis; Dashboard API and Registry/PBMS/Bridge dashboard UIs. Bridge/PBMS Celery worker/beat containers were running but had no health status displayed.

Staff Portal Hub is normally a standalone Vite app on port 5173, not a Docker container. Superset on port 8088 was healthy in an earlier snapshot but was not seen in the 2026-12-11 Docker listing.

## Current QA focus

- User created and approved two new synthetic Registry refugee records. Both appear in Refugee Dashboard; latest user-reported dashboard total is 102. Do not create more Registry records unless requested.
- PBMS manual QA has just started. User wants one-screen-at-a-time testing to identify defects and report them to developers. Latest conversation is waiting for user to confirm whether PBMS login succeeded and what screen is visible.
- PBMS demo configuration: programme UG_REF_CBI, benefit UGX_CASH, eligibility UG_REF_RECOGNISED, entitlement UG_REF_FLAT_100K, nominal flat entitlement UGX 100,000. Confirm unit (individual/household) before asserting calculations.
- No PBMS defect is confirmed in the current manual QA session yet.

## Where to continue

PBMS Odoo UI: http://localhost:8369/web/login
PBMS Staff API: http://localhost:8350/docs

PBMS username is admin. Setup guide says retrieve generated password locally from repositories/REFUGEE_PBMS/.env. A prior manual session used admin/admin, but do not assume that is current. Never copy password into this handover.

Start read-only: inspect existing programme/benefit configuration, then check whether the two approved Registry records are available to PBMS. Use synthetic Registry reference IDs, not names or sensitive personal data. Do not trigger a real or external disbursement.

Read LOCAL_ENVIRONMENT_AND_PORTS.md for endpoints, host ports, databases and login notes. Read OPERATIONS_AND_SAFETY.md for commands and safety. Read QA_PROGRESS_AND_OPEN_ISSUES.md for known defects and test history.
