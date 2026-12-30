# QA Progress, Defects, Risks and Next Actions

Last refreshed: 2026-12-11. Keep confirmed evidence separate from observations and untested work.

## Current workstream — PBMS manual QA

The user created and approved two new synthetic Registry refugee records. Both appear in Refugee Dashboard; latest user-reported total is 102. Do not create more Registry records without explicit request.

The user is starting manual PBMS QA screen by screen to identify defects and report them to developers. The latest conversation is waiting for the user to say whether PBMS login succeeded and what screen/menu is visible. Continue one action at a time; do not repeat the entire checklist.

Environment:
- Odoo UI: http://localhost:8369/web/login
- PBMS Staff API: http://localhost:8350/docs
- PostgreSQL host port 5635; Redis host port 6581.
- Login username admin. Password is in local repositories/REFUGEE_PBMS/.env; prior admin/admin was used once but may be stale.
- Demo programme: UG_REF_CBI
- Benefit: UGX_CASH
- Eligibility: UG_REF_RECOGNISED
- Entitlement: UG_REF_FLAT_100K
- Nominal flat entitlement: UGX 100,000.
- Historical PBMS smoke checks passed: login, target_registry='refugees', programme/summary wizard, cycle creation, API ping/docs and adapter tests. Historical evidence is not a substitute for current QA.

Continue:
1. Confirm login and current screen (do not ask again if user has answered).
2. Inspect existing programme and benefit configuration read-only.
3. Check whether the two approved Registry records are visible to PBMS, matching by synthetic Registry reference IDs only.
4. Verify source/status, duplicate prevention, eligibility, enrolment and entitlement calculations.
5. Test cycle creation/approval using synthetic/test-only records.
6. Stop before external payment; use Example Bank simulator only and reconcile results.
7. Record defects with evidence. Do not fix code unless explicitly asked.

Potential calculation: if entitlement is individual flat UGX 100,000 and both beneficiaries qualify, expected total is UGX 200,000. First confirm whether entitlement is per individual, household or another unit.

### PBMS coverage still to execute

- Login/session/role navigation.
- Programme required fields, duplicate code/name, date boundaries, currency, active/archive.
- Benefit/entitlement: zero, negative, precision, very large amount, missing programme association, duplicates.
- Registry integration: approved records visible, draft/rejected excluded, correct legal status/source reference, duplicate prevention, refresh/sync.
- Eligibility: status, missing data, age/household conditions, programme dates, explainable rejection reason.
- Enrolment: duplicates, household/head/member relationships, multiple programmes, suspend/reactivate.
- Payment cycle: date range, no eligible beneficiaries, duplicate cycle, amount calculation, edit/lock rules, duplicate beneficiary, cancellation/reopen.
- Approval/RBAC: maker-checker separation, unauthorized approval, state transitions, audit trail.
- Disbursement: simulator only; idempotency, retries, duplicate instruction protection, partial failure, reconciliation.
- Reports/dashboard: counts, totals and statuses reconcile to source records and payment ledger.

No PBMS defect is confirmed in the current manual QA session yet.

## Registry user-reported validation issues

The user previously reported these intake validation defects to developers. Treat as user-observed/reported; re-test before asserting current status:

1. Household phone accepts alphabetic/special characters; expected valid numeric phone format and length.
2. Household size inconsistent with male/female/child counts is accepted; expected cross-field consistency.
3. Family/surname accepts arbitrary special characters (example KUMAR@raha).
4. Given name accepts arbitrary special characters (example Angad*dmla).
5. DOB accepts implausible historical date (example year 1111); validate bounds/chronology.
6. Arrival date in Uganda accepts implausibly old date (example year 1000).
7. UASC child count accepts special-character value (example -).
8. Identity document number accepts arbitrary invalid characters; validate according to document type/country.
9. Identity document date fields need chronology/bounds checks.
10. RSD Application Date accepts implausible date (example year 1111).
11. If applicant classification/legal status is Host community, RSD Application Date may need hidden/disabled/not required. Confirm policy before classifying as defect.

## Registry technical findings

### REG-INT-001 — PBMS programme-sync endpoint missing (confirmed 2026-12-09)

- Registry develop revision at the time: 0b879a9. Programme-sync default was http://host.docker.internal:8350/programs.
- PBMS Staff API on port 8350 returned 404 for /programs; /api/programs and /api/v1/programs also returned 404. OpenAPI did not expose a programme route.
- Impact: Registry programme synchronizer could not retrieve expected { "programs": [...] } payload at configured endpoint.
- Safe action at the time: image built but program-sync container intentionally not started; Registry PROGRAMME codelist preserved.
- Developer action: agree intended PBMS API route, response schema/auth; implement/configure endpoint and contract test before enabling.
- Recheck current runtime/source. Docker snapshot 2026-12-11 shows refugee-registry-program-sync-1 running, but running status alone does not prove endpoint contract is fixed.

### REG-INT-002 / SYS-ERR-001 — missing UASC migration tables (local-only repair)

- Root cause: Registry startup migration tuple omitted UASC register/history/intake models and UASC domain service was not initialized. Intake save then queried missing g2p_intake_form_uasc_childs.
- Local-only repair in repositories/Refugee-Registry/refugee-extension/src/openg2p_registry_refugee_extension/app.py: imports/initializes G2PRegisterDomainServiceUASCChild and includes all three UASC models in migration.
- Verified after rebuild: g2p_register_uasc_childs, g2p_register_history_uasc_childs and g2p_intake_form_uasc_childs existed; Staff API healthy; domain tests 20/20 and Registry smoke 7/7 passed.
- Change was uncommitted local work, not confirmed upstream. Preserve it and inspect git status before any pull/rebuild. Developer should port to shared develop and add fresh/upgrade migration tests.
- Authenticated Next/save/reopen/finalize regression had not been completed in earlier report; do not claim full E2E sign-off from unit/smoke results.

### REG-DRAFT-001 — possible duplicate incomplete drafts

- Read-only audits showed submission counts 26 → 28, then 33 in later snapshots; additions were draft/pending rows and were not attributed to the QA session.
- Two earlier newest rows shared a normalized profile fingerprint but had different IDs/application references, created 21 seconds apart, with no identity-document/specific-needs/program-enrolment child rows.
- Root cause not confirmed. Do not edit/delete. Reproduce with authenticated test account and inspect autosave/draft semantics.

### Registry authentication blocker

- Smoke script's configured Keycloak staff account was rejected with invalid_grant / Invalid user credentials.
- Logs also showed user_not_found for username staffstaff.
- Verify actual username, enabled status, realm, client and password source with admin. No account/password changes were made.
- Raw unauthenticated POSTs returned 403 due to missing/invalid CSRF token; expected security behavior, not a defect.

### Registry unauthenticated UI React observation

- Playwright observed React minified error #301 during unauthenticated bootstrap/redirect in two runs; login form rendered and UI route returned HTTP 200 before redirect.
- Not confirmed in authenticated session. Do not report as confirmed defect until reproduced after valid login.

## Registry test evidence and historical baselines

- Registry smoke: 7/7 Playwright checks passed (Staff API, MDS, IAM, AWE, ID Generator, Keycloak OIDC metadata, UI sign-in route).
- Backend domain validation: 20/20 passed. Covered gender enum, household count consistency, household-head normalization, UASC count, DOB/arrival date, derived age and language list shape.
- Historical read-only DB snapshots: one intake form, one tab, nine sections; submission counts changed 26, 28, then 33; live refugee register was 101 before two newer approved records. These are historical, not today's authoritative total.
- Latest user-reported Dashboard count after two approved records: 102.
- Earlier authenticated intake lifecycle remained blocked/not run. Do not equate API health/domain tests with full UI E2E sign-off.

## Local changes to preserve — observed 2026-12-11

Root QA workspace git status:
- Modified: qa/playwright/README.md, package.json, playwright.config.ts, tests/system/refugee-system.spec.ts, tests/system/registry-ui-diagnostic.spec.ts, tsconfig.json.
- Untracked: backups/, docs/setup/DOCKER_COMPOSE_WATCH.md, new Playwright checklists/data/fixtures/helpers/pages/reporters/module tests, qa/registry/, tooling/scripts/watch-all.sh, tooling/scripts/watch-pbms-odoo-addons.py.

Source checkout status:
- Registry: modified refugee-extension/src/openg2p_registry_refugee_extension/app.py; untracked compose.watch.yaml.
- Bridge: modified vendor/bridge/core/celery-workers/src/openg2p_g2p_bridge_celery_workers/tasks/mapper_resolution_task.py; untracked compose.watch.yaml.
- PBMS: untracked compose.watch.yaml.
- Staff Portal Hub: modified Portal_hub/README.md.
- SPAR/Dashboard/CI-CD status not captured; inspect before changing.
- Root QA repo branch was main. Do not discard, stash permanently, reset or overwrite these files.

## Outstanding work

1. Continue PBMS manual QA one screen at a time; confirm login/current page first.
2. Verify PBMS can see the two approved Registry records using read-only checks.
3. Re-test REG-INT-001 against current endpoint and running program-sync container.
4. Inspect logs for unhealthy Registry worker/AWE/ID Generator and program-sync; do not restart/change until cause is known.
5. Preserve and upstream-review Registry UASC migration and Bridge mapper idempotency patches; do not commit/push without user approval.
6. Reconcile Dashboard total 102 with Registry live rows and PBMS beneficiary counts using read-only queries.
7. Confirm whether Superset-Dashboard remains separate; port 8088 is historical, not confirmed running.
8. Complete authenticated Registry E2E only after valid test account is established.

## Registry auth / Master Data dropdown follow-up — 2026-12-23

Status: local middleware correction deployed; authenticated end-to-end acceptance still pending.

- Registry application checkout remains on `develop`. Existing user modifications/untracked files were preserved.
- Root cause found for the bad post-login return target: `ui/staff-ui/overrides/src/proxy.ts` supplied `request.nextUrl.href` as IAM's explicit `redirect_uri`. The configured IAM callback itself is `http://localhost:8220/auth/callback`, and the login provider's default public destination is `http://localhost:3150/`.
- Local correction now derives the redirect origin from `REDIRECT_URL` and preserves request path/query. Original middleware was backed up at `backups/registry-proxy.ts.pre-auth-redirect-fix-2026-12-23.bak`.
- Rebuilt and recreated only Registry `staff-ui`; build succeeded and the new container is healthy. No databases, volumes, IAM, Keycloak, Master Data, or other application modules were reset/rebuilt.
- Verified unauthenticated `GET /en` now returns a 307 with `redirect_uri=http://localhost:3150/en`. `/api/login` still redirects to Keycloak on port 8280 and uses the IAM callback on port 8220.
- Auth guard behavior is confirmed from the compiled Staff UI proxy: no access/ID cookies returns 401 `G2P-AUT-LOGIN-REQUIRED`; an ID token without access token returns 413; with an access token it forwards a Bearer token to Master Data. A direct unauthenticated Master Data request separately returns 401 `G2P-AUT-401`.
- A fresh automated browser attempt with the configured local test credentials was rejected by Keycloak (invalid username/password); no credentials were changed. A headed fresh-browser diagnostic is waiting for a valid staff sign-in and logs only cookie metadata and safe response codes, never token values.
- Still pending: successful fresh login, final post-login URL, cookie size/domain/path/expiry, authenticated dropdown response source, Region→Settlement dependent option loading, logout and re-login.
- Detailed evidence: `qa/reports/REGISTRY_AUTH_DROPDOWN_FIX_2026-12-23.md`.

Do not mark this issue VERIFIED END-TO-END until the pending fresh-session checks pass. Do not disable authentication or reset Keycloak users as a workaround.


## Registry rebuild update — 2026-12-24

- Rebuilt Registry-local service images and recreated all 13 Registry containers without deleting named volumes or resetting databases.
- Deployed OpenG2P IAM 1.5.0 as `local/iam-staff-portal-api:1.5.0-compatible`; persisted this image selection in `repositories/Refugee-Registry/docker-compose.override.yml`.
- Corrected the Registry bootstrap helper to use the IAM 1.5.0 `iam_staff_api` package and client-scoped application/role/permission tables. Bootstrap rerun completed successfully.
- Verified the IAM permission lookup returns HTTP 200 with a client-keyed permission map: 72 distinct permission mnemonics when all 11 Registry roles are requested.
- Master Data codelist seed completed (61 attributes, 366 values, 1,271 geo units). Registry demo seed verified 100 synthetic rows.
- PostgreSQL and MinIO backups are under `backups/registry-rebuild-20261224-1450/`.
- All Registry containers are running; all containers with health checks are healthy. IAM, Master Data, and Staff API `/ping` checks pass. Staff UI pre-auth redirect points to `http://localhost:3150/en`.
- Remaining acceptance: fresh authenticated browser session, Intake Form dropdown population, Region → Settlement cascade, logout/re-login. Do not claim UI acceptance until this passes.
- Detailed evidence: `qa/reports/REGISTRY_AUTH_DROPDOWN_FIX_2026-12-23.md`.

## Registry clean re-clone and rebuild — 2026-12-24

- Fresh Registry clone is at `repositories/Refugee-Registry`, branch `develop`, commit `d4b37cc`.
- The active `repositories` folder now has exactly seven entries; duplicate PBMS alias and IAM source checkout are archived outside it. `CI-CD-Monitor` remains active. The setup guide's Superset-Dashboard URL returned repository-not-found.
- Registry volumes were reset after PostgreSQL, MinIO, Redis, and Keycloak backups were created. Keycloak DB was separately backed up and reinitialized to synchronize the new local .env demo credentials.
- IAM 1.5.0 compatibility changes are applied locally to the bootstrap image/source and compose image selection; auth and permission enforcement remain enabled.
- Master Data seed and current Region/Settlement upgrade completed: 4 regions, 149 settlements; Central returns 27 settlement options.
- Registry demo data: 100 refugees, 154 programme enrolments.
- Final standalone smoke test passed; authenticated Region API returns HTTP 200 and 4 values; Settlement API returns HTTP 200 and 27 values for CENTRAL; 13 Registry containers running, all healthchecked services healthy.
- Intake Form route is present in the built Staff UI. Fresh browser acceptance still pending: hard-refresh, re-login with the current staff credentials in Registry .env, then verify Region -> Settlement interaction.
- Full report: `qa/reports/REGISTRY_CLEAN_RECLONE_2026-12-24.md`.

## Registry intake 403 fix — 2026-12-24

- Symptom: get-all-intake-forms, get-vc-configuration and get-import-file-configuration returned 403 in Staff UI.
- Cause: Staff API iam-core 1.4.0 sent the old permission lookup format to IAM 1.5.0, which returned an empty permission map.
- Local fix (uncommitted): `docker/staff-api/patch_iam_permissions.py`, applied by `docker/staff-api/Dockerfile`. Only staff-api was rebuilt. RBAC remains enabled.
- Rollback: image `local/staff-api:pre-iam-fix`; Dockerfile copy in `backups/staff-api.Dockerfile.pre-iam-fix-20261224`.
- Also restarted awe (token signature errors); not yet re-verified.
- Verified: container healthy, patch present, IAM returns intake permissions in the new format.
- Not tested: authenticated browser acceptance (form opens, dropdowns, save).

## PBMS login "Client not found" fix — 2026-12-24

- Symptom: login from http://localhost:8369 showed "Client not found"; Keycloak auth request for `refugee-pbms-odoo` returned 400.
- Cause: the client was missing from realm `refugee`. Likely lost when the Keycloak database was reinitialized during the Registry rebuild (inferred, not proven).
- Fix: ran `python3 scripts/setup-keycloak.py` in `repositories/REFUGEE_PBMS`; it reported the client as created.
- Script also manages realm roles, and roles of users `staff`, `alex.carter`, `admin` (creates them if missing), and removes user `approver` if present.
- Verified: the authorization URL now returns HTTP 200.
- Not tested: full sign-in to Odoo, user mapping after the Keycloak reset, client logins of other apps.
- No PBMS database changes were made.

## Six-module health check — 2026-12-24 (test only, nothing fixed)

- HTTP checks responded for Registry, PBMS, SPAR, G2P Bridge and Dashboard. Staff Portal Hub (port 5173) was not running; not started.
- PBMS defect: celery worker tasks fail with OperationalError connecting to host.docker.internal:5535 (Registry DB). From the worker and PBMS staff-api, IPv4 192.168.65.254 connects; IPv6 fdc4:f303:9324::254 is unreachable.
- PBMS observation: staff-api logs "Error fetching beneficiary list summary: 'NoneType' object has no attribute 'id'". Cause not investigated.
- Not tested: authenticated UI flows, end-to-end integration, payments, existing test suites.

## PBMS approval failure and dashboard HTTP 500 fix — 2026-12-24

- Symptom: PBMS programme approval failed at scorecard processing; dashboard registry, PBMS and bridge endpoints returned 500.
- Cause: database roles `pbms_reader` and `dashboard_ro` were missing from the Registry PostgreSQL (password authentication failed). Likely lost in the Registry volume reset (inferred).
- Correction: the earlier health-check note blamed IPv6 for the PBMS failure. That was wrong; IPv4 connected and the password was rejected. No network change was made.
- Fix: ran `REFUGEE_PBMS/scripts/grant-registry-readonly.sh` and `Refugee-Dashboard/scripts/grant-dashboard-readonly.sh` (the latter re-applies the role on all four databases).
- Not run: `grant-bridge-readonly.sh`, `grant-beneficiaries-readonly.sh` (marked for manual operator use only).
- Verified: both roles log in to the Registry DB; legal-status, PBMS beneficiaries summary and bridge by-region return 200.
- Not tested: retry of the failed PBMS approval, all dashboard screens.
- Rollback: `REFUGEE_PBMS/scripts/revoke-registry-readonly.sh`, `Refugee-Dashboard/scripts/revoke-dashboard-readonly.sh`.

## PBMS shows no eligible people for age rule — 2026-12-24

- Symptom: programme `flood_relief_program` with `age >= 15` produced 0 registrants.
- Cause: `age` was empty for 100 of 101 rows in `g2p_register_refugees` (all 101 had `birth_date`). Rules were saved correctly and worker jobs completed. Likely the demo seed inserts rows without deriving age (inferred).
- Fix: ran `Refugee-Registry/scripts/upgrade-refugee-age.sh --yes` (101 live rows recalculated, 2 history rows filled).
- Verified by SQL: 93 rows have age >= 15; 75 of those also have household_size >= 1.
- Not tested: a new PBMS eligibility list after the fix.
- Re-run the script after any reseed, and regularly as birthdays pass. No rollback prepared (derived column).

## PBMS rule editor "domain cannot be empty" — 2026-12-24

- Symptom: saving a programme failed with "Eligibility rule must define at least one condition" although a rule had been entered.
- Cause: the domain widget calls `search_count` on `g2p.register.refugees` (`_auto = False`, no table in pbmsdb), which crashed. That this left the domain empty on save is inferred from the log sequence.
- Fix: `odoo-addons/g2p_registry_type_refugee/models/register_refugees.py` now returns 0 from `search_count` and no records from `web_search_read`. Restarted pbms-odoo only.
- Limitation: the rule editor's record preview always shows 0.
- Rollback: `backups/register_refugees.py.pre-searchcount-20261224`, then restart pbms-odoo.
- Verified: Odoo healthy; `search_count` returns 0 without error in odoo shell.
- Not tested: saving a rule in the browser. Change is uncommitted.
