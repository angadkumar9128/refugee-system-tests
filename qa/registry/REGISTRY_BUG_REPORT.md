# Refugee Registry — QA Findings / Bug Report

Run date: 2026-12-08
Environment: local Docker Compose, Registry Staff UI :3150, Staff API :8271
Scope: initial technical validation and readiness for full authenticated UI E2E.

## Executive status

- Confirmed functional bugs: 1 (REG-INT-002, local fix applied; upstream patch required); PBMS integration defect REG-INT-001 remains open
- Backend domain validation tests: 20 passed
- Service/UI availability checks: passed
- Authenticated end-to-end workflow: BLOCKED / NOT SIGNED OFF
- Five synthetic records created: 0
- Existing database/demo records modified: 0

This is not a clean bill of health. The authenticated intake, submission, approval, rejection, persistence and search workflows have not yet been exercised, so no conclusion about their correctness should be drawn.

## Findings

### QA-BLOCKER-01 — Authenticated UI workflow could not be executed

- Severity: Blocker for this QA run (not yet classified as a product defect)
- Area: Registry Staff UI / Keycloak / AWE
- Evidence:
  - Staff UI /en returns HTTP 200.
  - Registry Staff API /ping returns HTTP 200.
  - Registry API /docs and OpenAPI return HTTP 200.
  - Direct API POST requests made without the authenticated browser session/CSRF token return HTTP 403 with `G2P-AUT-403` / “CSRF token missing or invalid”.
  - Remote execution safety controls blocked entering the supplied account passwords into the remote test process. No credential was stored in a file or printed.
- Impact: Cannot responsibly submit, approve or reject records through the real workflow from this session.
- Required next step: Run the authenticated Playwright flow from the user's local terminal after entering the credentials into local environment variables. Do not disable CSRF or weaken authentication to make tests pass.
- Status: BLOCKED.

### QA-NOTE-02 — CSRF protection is active

- Severity: Informational / expected security control
- Evidence: Unauthenticated API POSTs to read-only metadata endpoints returned 403 due to missing CSRF token.
- Impact: API-level tests must use a valid authenticated session and its CSRF mechanism; raw requests are not a valid substitute for the browser workflow.
- Classification: Not a bug.

### QA-NOTE-03 — Validation helpers behave as expected for tested cases

- Severity: Informational / positive evidence
- Evidence: 20 non-persistent tests passed in the running staff-api container.
- Cases covered: invalid gender enum, household size zero, negative member counts, household member sum exceeding household size, children exceeding household size, invalid relationship code, head-of-household relationship clearing, household data clearing when disabled, decimal/negative child count, child-count clearing for non-UASC status, malformed DOB schema validation, future DOB/arrival date, server-derived age, valid household values and language-list shape/blank items.
- Classification: Not a bug.

### QA-REVIEW-04 — Invalid date parser fallback needs an API-level regression assertion

- Severity: Low / review item, NOT a confirmed defect
- Evidence: The helper parse_date returns None when given an unparseable string. The intake Pydantic schema separately rejects malformed DOB values, and that schema rejection passed.
- Impact: Current evidence does not demonstrate a defect for the intake endpoint. Other paths that call parse_date without first applying the same schema could potentially treat malformed values as absent.
- Required next step: Include malformed dates for every date field in the authenticated UI/API matrix and verify the actual endpoint rejects rather than silently clearing them.
- Classification: Review item only; do not assign to developers as a confirmed bug until reproduced.

## No destructive or persistent test actions

- No intake submission was created.
- No approval or rejection was executed.
- No existing refugee record was edited.
- No database, Redis or MinIO volume was reset or deleted.
- No Keycloak account/password was changed.
- The backend validation suite operates on in-memory payloads only.

## Developer handoff rule

Only promote an item to a confirmed bug when the final E2E report includes:
1. Reproducible steps and test ID.
2. Expected versus actual behavior.
3. Affected page/API and request/response evidence.
4. Screenshot or Playwright trace where applicable.
5. Synthetic record ID if a persistent test record was created.

## Continuation findings — 2026-12-09

### REG-INT-001 — New PBMS programme-sync points to a missing API endpoint
- Severity: High (integration feature unavailable)
- Status: CONFIRMED
- Introduced by upstream Registry revision: b5eb42e / merge 0b879a9.
- Configured default: http://host.docker.internal:8350/programs.
- Evidence: GET http://127.0.0.1:8350/programs returned HTTP 404 (G2P-REQ-404). The OpenAPI document served on port 8350 identifies the service as Common and contains no programme endpoint. /api/programs and /api/v1/programs also returned 404.
- Expected: PBMS exposes a documented endpoint returning the { "programs": [...] } structure consumed by scripts/sync_pbms_programs.py, or Registry points to the actual supported PBMS endpoint and auth configuration.
- Actual: Endpoint is absent; the new synchronizer cannot fetch programme data.
- Impact: New PBMS programme-sync feature cannot work as configured.
- Safe action taken: Built refugee-registry-program-sync image but deliberately did not start its container. Existing Registry PROGRAMME codelist values were preserved.
- Developer action: Confirm the intended PBMS API service/route, implement or configure it, document response shape/auth, and add a contract/integration test before enabling the service.

### QA-BLOCKER-02 — Configured smoke-test staff credential is rejected by Keycloak
- Severity: Blocker for authenticated QA (environment/test-account configuration; not yet a product defect)
- Status: CONFIRMED BLOCKER
- Evidence: scripts/smoke-test.sh passed six service health checks, then its Keycloak password-grant check for the configured demo staff account returned invalid_grant / Invalid user credentials.
- Impact: Automated smoke script cannot continue to its later checks; authenticated submission and approval tests remain blocked.
- Developer/admin action: Verify that the test staff account exists, is enabled, belongs to the correct refugee realm/client and has the expected test password. Do not weaken CSRF or authentication. Keep credentials out of repository files and logs.

### QA-REVIEW-05 — Programme sync updates base codelist rows only
- Severity: Medium / review (not yet confirmed as a user-visible defect)
- Status: NEEDS MDS API verification
- Evidence: scripts/sync_pbms_programs.py updates/deletes g2p_attribute_values for PROGRAMME; it does not update g2p_list_versions or g2p_list_version_values.
- Required action: Verify which catalogue the live MDS API serves for the PROGRAMME dropdown. If it serves the published version tables, update the sync transaction to publish a new list version or safely maintain those rows as well. Add a regression test proving the new PBMS programmes appear in the actual Registry UI dropdown.

### Positive deployment and validation evidence
- Registry upstream develop is at 0b879a9; local branch is clean apart from the preserved untracked compose.watch.yaml.
- Staff API, staff UI, Celery worker and Celery beat were rebuilt/recreated and became healthy.
- Playwright: 7/7 tests passed (staff API, MDS, IAM, AWE, ID Generator, Keycloak OIDC and UI sign-in page).
- Backend domain validation: 20/20 tests passed in the rebuilt staff-api container.
- Intake form metadata: one Refugee Individual Intake Form, one intake tab, nine ordered sections.
- Existing MDS seed spot-check: PROGRAMME 6, COUNTRY_OF_ORIGIN 6, LANGUAGE 13, REFUGEE_HOUSEHOLD_RELATIONSHIP 7. PROGRAMME rows match the six values in data/codelists/refugee/programme.json.
- No database volumes or seed jobs were reset/re-run; no existing record was modified; no new record was ingested.

### REG-DRAFT-001 — Two duplicate incomplete drafts observed during QA window
- Severity: Medium (potential duplicate-draft / autosave defect)
- Status: OBSERVED — root cause not yet confirmed
- Evidence: The database baseline previously showed 26 intake submissions (25 DRAFT/PENDING, 1 FINAL/APPROVED). A later read-only audit showed 28 submissions (27 DRAFT/PENDING, 1 FINAL/APPROVED), i.e. two additional draft rows.
- Two newest rows:
  - submission_id 718a09e5-5c37-4e74-88ec-e805b4da707f; application_reference 2026DEC09-268176; created 2026-12-09 07:26:57.495748 UTC.
  - submission_id 9481d675-cdc9-4f6b-ad4c-f471c8e7c573; application_reference 2026DEC09-268380; created 2026-12-09 07:27:18.614498 UTC.
- Both rows are DRAFT/PENDING, created_by Staff Registrar, submission_source STAFF_PORTAL. Their normalized profile fingerprint is identical (e58659f69574565586fc87821a69ffbb); only a surname field was populated among the core identity fields checked. Neither has identity-document, specific-needs or programme-enrolment child rows.
- Expected: one in-progress intake session should retain and reuse the same submission_id/application_reference across autosaves, refreshes and retry/double-click scenarios.
- Actual: two separate incomplete draft submissions with the same profile fingerprint appeared 21 seconds apart.
- QA action: no form submit/approve action was intentionally triggered by this run. The already-open Staff Registrar form tab was inspected read-only. No records were deleted or edited; both drafts are preserved for investigation.
- Impact: duplicate drafts can clutter the review queue and create ambiguity for registrars.
- Required investigation: correlate the two timestamps with staff-api request logs/audit trail; inspect frontend autosave and retry logic; ensure a stable submission_id/idempotency key is retained for the whole form session; add a regression test for duplicate save requests.
- Do not delete these rows until the owner confirms they are disposable test data.



### REG-INT-002 — UASC intake tables omitted from startup migration
- Severity: HIGH — blocks saving/navigating intake when UASC child model is queried.
- Status: CONFIRMED; local-only fix applied and staff-api rebuilt. Needs upstream developer patch/review.
- User symptom: clicking Next after filling intake fields can show SYS-ERR-001 — UNEXPECTED_ERROR.
- Evidence: staff-api logs at 2026-12-09 07:38:10 UTC show save_intake_form_submission raising asyncpg UndefinedTableError: relation "g2p_intake_form_uasc_childs" does not exist. The exception is caught and logged by g2p_intake_form_data_controller.
- Database evidence before fix: refugee_registry_db contained g2p_intake_form_refugees, identity_documents, specific_needs and programme_enrolments, but none of the three UASC tables.
- Code evidence: register_domain/models/__init__.py exports G2PRegisterUASCChild, G2PRegisterHistoryUASCChild and G2PIntakeFormUASCChild, and uasc_child.py declares the table names. However, app.py omitted all three classes from the migrate_database() model tuple and omitted G2PRegisterDomainServiceUASCChild from service initialization.
- Root cause: the updated extension's startup migration never called create_migrate() for the UASC register, history and intake models. The local database therefore remained without the UASC intake table while save logic queried it.
- Local repair: added the three UASC models to app.py migration list, imported and initialized G2PRegisterDomainServiceUASCChild, rebuilt refugee-registry-staff-api and force-recreated only staff-api. No DB volumes were reset and no records were deleted.
- Verification so far: PostgreSQL now lists all three tables: g2p_register_uasc_childs, g2p_register_history_uasc_childs, g2p_intake_form_uasc_childs. Staff API /ping returns HTTP 200.
- Remaining verification: reproduce the original Next action in an authenticated browser session, verify no SYS-ERR-001, save/reopen draft, and confirm child rows persist. Authenticated interaction has not yet been executed in this continuation.
- Developer action: apply the same app.py change upstream, add a startup migration test asserting all three UASC tables exist on a fresh DB and an upgrade DB, and add an authenticated regression test for advancing/saving the intake form with UASC section empty and populated.


### Post-fix verification — 2026-12-09
- Staff API rebuilt from the locally patched extension and force-recreated.
- All three UASC tables are now present in refugee_registry_db.
- Staff API /ping: HTTP 200; container status: running/healthy.
- No new UndefinedTableError or g2p_intake_form_uasc_childs error appeared in the post-restart 10-minute log window.
- Backend domain validation rerun: 20/20 passed.
- Registry Playwright service/auth-route smoke rerun: 7/7 passed.
- The original authenticated Next-button action is still not verified. The browser tab read operation became unavailable, and automated credential entry remains blocked by the remote execution safety control. Therefore REG-INT-002 is locally mitigated but not yet confirmed fixed from the user's browser perspective.


## Current-session UI diagnostic note — 2026-12-09
- Headless Chromium reached the Registry UI at http://127.0.0.1:3150/en (HTTP 200), then redirected to Keycloak refugee realm sign-in.
- Unauthenticated page emitted React minified error #301, one HTTP 401 resource error, and an aborted /api/login request during the login redirect. This is a lead for authenticated reproduction, not yet a confirmed bug.
- Current browser tab already has an authenticated Registrar intake form with a populated profile. It was deliberately left untouched; no Next, Save, Submit, Approve or Reject action was triggered.
- Authenticated intake UI validation and lifecycle remain NOT RUN. Do not treat the diagnostic as completion of the full Registry E2E gate.


## REG-UI-002 — React runtime error #301 during unauthenticated Registry UI bootstrap

**Status:** Open / needs authenticated reproduction  
**Severity:** Medium (provisional; impact after successful login not yet established)  
**Environment:** Registry Staff UI `http://localhost:3150/en`, Chromium via Playwright 1.65.2, 2026-12-09.

**Evidence:** Two separate fresh Playwright browser contexts loaded the Registry UI. The UI route returned HTTP 200 and redirected to the Keycloak `refugee` realm login page. The Keycloak login page rendered the username and password fields and Sign In button. During bootstrap, the browser captured an unauthenticated `GET /api/me` HTTP 401 and React minified error #301. The same runtime error appeared in both runs.

**Expected:** Unauthenticated users should be redirected to Keycloak without an uncaught React runtime error.  
**Actual:** The login page renders, but a React #301 page error is emitted during redirect/bootstrap.  
**Next investigation:** Reproduce after a successful registrar login and inspect the React component stack/source map. If it only occurs before redirect, verify the unauthenticated bootstrap path and ensure 401 handling does not cause a render loop. Do not disable authentication or suppress API authorization errors.

**Important:** This is not yet a confirmed authenticated-user blocker. It was observed only before login; keep severity provisional until authenticated workflow testing.

## REG-DATA-002 — Intake draft count increased during QA window

**Status:** Observation / owner attribution required  
**Severity:** Medium (provisional data-integrity concern)  

The read-only count changed from 28 submissions in the prior audit to 33 in the latest audit. Current state is 32 DRAFT/PENDING and 1 FINAL/APPROVED; live refugee register remains 101. The five net additions are drafts and were not created by the current QA automation. The connected browser already had an existing registrar session; no attempt was made to alter any draft or infer who created them. Confirm with the application owner whether these are expected operator activity, autosaves, or duplicate sessions. Preserve all rows until reviewed.

## Continuation findings — 2026-12-23

### REG-UI-003 — Intake dropdown requests raced Staff UI authentication

- Severity: High — blocks usable authenticated intake-form metadata until the page is loaded through the authenticated path.
- Status: Local fix applied and deployed to `staff-ui`; final authenticated dropdown validation remains pending.
- Live browser evidence (sanitized): the connected Chrome tab showed repeated `401 - Unauthorized` notifications and six native selects containing only `Select` (Gender, Marital Status, Country of Origin, Nationality, Current Region and Current Settlement).
- `/api/me` returned HTTP 200 for the existing Staff Registrar session (`preferred_username: staff`); no cookies or tokens were exposed.
- Source/container evidence: the compiled `/api/attributes/values` route rejects requests before forwarding when `X-Access-Token` is absent. Master-data API authentication is disabled for this local stack, and its logs contained no corresponding attribute requests. IAM `get_logged_in_user` and permission calls returned HTTP 200. This rules out missing seeded rows and does not justify changing Keycloak roles.
- Root cause: the protected page could render and start page-level attribute requests before the IAM callback had established token cookies. Those early requests were correctly rejected by the proxy and were not retried.
- Local repair: `ui/staff-ui/overrides/src/proxy.ts` now redirects protected page requests without token cookies through the existing `/api/login` flow. `docker-compose.yml` health check now probes `/api/login` and accepts its expected 307 redirect. API authorization behavior was not weakened.
- Deployment evidence: `docker compose build staff-ui` completed successfully; only `staff-ui` was recreated. It is healthy. Unauthenticated requests to the intake page return HTTP 307 to `/api/login`; unauthenticated `/api/me` and `/api/attributes/values` remain HTTP 401.
- Preservation: no database, Redis or MinIO volume was deleted or reset; no credentials or Keycloak roles were changed; existing records and local working-tree changes were preserved.
- Remaining limitation: Chrome computer-use stopped while opening native DevTools, so a direct Network-panel capture of the authenticated request headers could not be completed. The post-deploy browser session was not re-driven through region and settlement selection; those dependent dropdowns still require one authenticated manual/Playwright pass before this is marked fully verified.
