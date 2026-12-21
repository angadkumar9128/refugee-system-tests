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
