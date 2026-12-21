# Architecture and Repository Map

Snapshot: 2026-12-11

## End-to-end business flow

1. Refugee Registry is the source of truth for intake, identity, household, legal status and refugee lifecycle records.
2. SPAR provides beneficiary/identity mapping services used to resolve Registry identities to payment-facing beneficiary identifiers.
3. PBMS consumes Registry beneficiary information through a restricted read-only PostgreSQL integration and manages programme configuration, eligibility, enrolment, entitlements and payment cycles.
4. G2P Bridge orchestrates payment delivery, resolves beneficiary mappings through SPAR and calls the configured payment partner.
5. Example Bank is the local simulator for test payment instructions and reconciliation. It is not a real bank.
6. Refugee Dashboard exposes Registry, PBMS and Bridge operational views.
7. Staff Portal Hub is a separate Vite/React staff interface and uses Keycloak/OIDC SSO.
8. CI-CD-Monitor monitors/reports GitHub Actions health. It is not a beneficiary/payment runtime service.

Conceptual flow:
Registry → PBMS (read-only Registry data) → G2P Bridge → SPAR identity mapping + Example Bank simulator → reconciliation/analytics dashboards

Confirm live routes, authentication contracts and event sequences from current source README/OpenAPI before changing integrations.

## Local repositories

| Local directory | Upstream repository | Branch | Responsibility |
|---|---|---|---|
| repositories/Refugee-Registry | REFUGEE-SYSTEM/Refugee-Registry | develop | Intake, refugee register, MDS, IAM integration |
| repositories/Refugee-SPAR | REFUGEE-SYSTEM/Refugee-SPAR | develop | Mapper and beneficiary APIs / identity mappings |
| repositories/Refugee-G2P-Bridge | REFUGEE-SYSTEM/Refugee-G2P-Bridge | develop | Partner API, payment orchestration, Example Bank |
| repositories/REFUGEE_PBMS | REFUGEE-SYSTEM/REFUGEE_PBMS | develop | Programme-based benefit management, Odoo, Staff API |
| repositories/Refugee-Dashboard | REFUGEE-SYSTEM/Refugee-Dashboard | develop | Dashboard API and Registry/PBMS/Bridge UIs |
| repositories/Staff-Portal-Hub | REFUGEE-SYSTEM/Staff-Portal-Hub | develop | Standalone Vite/React staff portal, Keycloak SSO |
| repositories/CI-CD-Monitor | REFUGEE-SYSTEM/CI-CD-Monitor | main | GitHub Actions monitoring/reporting |

Superset-Dashboard was referenced previously, but no checkout was present in repositories/ on 2026-12-11. Earlier Superset database/views and port 8088 were mentioned; confirm current ownership and deployment.

## Important data stores

| Service | Database(s) |
|---|---|
| Registry | refugee_registry_db |
| Registry Master Data | refugee_master_data_db |
| Registry IAM | iam_staff |
| PBMS | pbmsdb, bgtaskdb |
| SPAR | spardb |
| G2P Bridge | g2pbridgedb |
| Example Bank simulator | examplebankdb |
| Superset (historical) | supersetdb |

Services have separate data stores. Do not assume cross-database writes are allowed. Registry-to-PBMS and dashboard access should use configured restricted read-only users. Bridge has dashboard read-only grant/revoke scripts.

## Integration boundaries

- Registry owns refugee identity and status. PBMS consumes core Registry data; it must not become a competing source of truth.
- PBMS Registry DB access uses a restricted read-only PostgreSQL account; PBMS grant/revoke scripts exist.
- Bridge integrates with SPAR and Example Bank simulator. Use synthetic beneficiaries only.
- Dashboards should use restricted read-only access and reconcile totals to source systems.
- Keycloak realm is refugee; staff applications use OIDC/SSO.
- API POST requests need a valid authenticated session and CSRF token. Unauthenticated POST 403 is expected security behavior, not by itself a defect.

## Important source locations

- Root setup: README.md, docs/setup/LOCAL_SETUP.md
- Setup completion history: docs/setup/SETUP_COMPLETION.md
- Repository audit: docs/architecture/REPOSITORY_AUDIT.md
- QA strategy: docs/test-strategy/QA_STRATEGY.md
- Registry data model/limitations: repositories/Refugee-Registry/docs/DATA_MODEL.md and KNOWN_LIMITATIONS.md
- PBMS architecture/data model/limitations: repositories/REFUGEE_PBMS/docs/ARCHITECTURE.md, DATA_MODEL.md, KNOWN_LIMITATIONS.md
- SPAR architecture: repositories/Refugee-SPAR/docs/ARCHITECTURE.md
- Bridge architecture/patches: repositories/Refugee-G2P-Bridge/docs/ARCHITECTURE.md and PATCHES.md
- Dashboard architecture: repositories/Refugee-Dashboard/docs/ARCHITECTURE.md
- PBMS Registry read-only scripts: repositories/REFUGEE_PBMS/scripts/grant-registry-readonly.sh and revoke-registry-readonly.sh
- PBMS seeds: repositories/REFUGEE_PBMS/scripts/seed-programs.sh and seed-uganda-master-data.sh
- Registry programme sync: repositories/Refugee-Registry/scripts/sync_pbms_programs.py
- Registry upgrades: repositories/Refugee-Registry/scripts/upgrade-current-settlement.sh, upgrade-form-updates.sh, upgrade-household-section.sh, upgrade-refugee-age.sh
- Bridge demo/smoke: repositories/Refugee-G2P-Bridge/scripts/seed-demo.sh and smoke-test.sh
- Dashboard smoke/status: repositories/Refugee-Dashboard/scripts/smoke-test.sh and status.sh
