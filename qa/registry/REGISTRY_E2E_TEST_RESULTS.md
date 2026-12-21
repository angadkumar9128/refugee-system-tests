# Registry E2E Test Results — 2026-12-09

## Executive summary

**Status: PARTIAL PASS — authenticated Registry workflow remains blocked.**

The upstream Registry develop branch was updated to 0b879a9. The changed application images were built, the staff API/UI and Celery containers were recreated, and the rebuilt services became healthy. Seven Playwright smoke tests and twenty backend domain-validation tests passed.

The complete form-entry, submission, approval/rejection and five-record workflow has NOT been executed. The configured staff test credential used by the repository smoke script was rejected by Keycloak. No credentials were changed and no authentication protections were bypassed.

## 1. Upstream source and deployment

| Item | Result |
|---|---|
| Repository | REFUGEE-SYSTEM/Refugee-Registry |
| Branch | develop |
| Previous revision | 9f9a2ac |
| Updated revision | 0b879a9 |
| Update method | Fast-forward; three upstream commits |
| Compose validation | PASS |
| Images built | staff-api, celery-worker, celery-beat, staff-ui, program-sync |
| Containers recreated | staff-api, celery-worker, celery-beat, staff-ui |
| Container health after restart | All four healthy |
| Database/Redis/MinIO volumes | Preserved; not reset |
| Seed/bootstrap one-shot services | Not rerun |
| PBMS program-sync container | Not started; endpoint 404 |

The untracked compose.watch.yaml in the Registry repository was preserved.

## 2. Automated test results

### Playwright

Command:
    cd /home/kumar/REFUGEE-SYSTEM/qa/playwright
    PW_MODE=headless npx playwright test tests/modules/registry.spec.ts --project=chromium --workers=1

Result: **7 passed**

- REG-001 Registry Staff API health
- REG-002 Master Data API health
- REG-003 IAM Staff API health
- REG-004 AWE health
- REG-005 ID Generator health
- REG-006 Keycloak refugee realm OIDC metadata
- REG-007 Registry Staff UI sign-in route

Detailed output:
    qa/reports/playwright/module-checklist-results.md

### Backend domain validation

Executed qa/registry/test_domain_validation.py inside the rebuilt refugee-registry-staff-api-1 container.

Result: **20 passed**

Coverage includes:
- Gender enum validation.
- Household size minimum and non-negative counts.
- Household member totals and children count.
- Household head relationship normalization.
- Clearing household fields when household is disabled.
- UASC child-count validation and normalization.
- Malformed/future DOB and future arrival date.
- Server-derived age.
- Language list shape and blank-item validation.

No database writes are performed by this suite.

## 3. Intake form and seed baseline

Read-only database inspection found:

| Data | Observed |
|---|---:|
| Intake form definitions | 1 |
| Intake form tabs | 1 |
| Ordered intake form sections | 9 |
| Existing intake submissions | 26 |
| DRAFT / PENDING | 25 |
| FINAL / APPROVED | 1 |
| MDS PROGRAMME values | 6 |
| MDS COUNTRY_OF_ORIGIN values | 6 |
| MDS LANGUAGE values | 13 |
| MDS REFUGEE_HOUSEHOLD_RELATIONSHIP values | 7 |

The Refugee Individual Intake Form points to register a0000000-0000-0000-0000-000000000002 and form c0000000-0000-0000-0000-000000000002. The nine sections are present in the expected UI order: Personal Identity, Household Details, UASC, Identity Documents, Legal Status, Specific Needs, Health & Disability, Targeting & Eligibility, and Consent & Data Protection.

The six existing PROGRAMME values match data/codelists/refugee/programme.json.

No seed script was rerun because the existing database already contains persistent submissions and live register data. This avoids accidental duplicate demo data or destructive changes.

## 4. API contract inspection

The live Registry Staff API OpenAPI document contains these intake endpoints:
- render_intake_form
- save_intake_form_submission
- finalize_intake_form_submission
- approve_intake_form_submission
- reject_intake_form_submission
- get_intake_form_submission
- search_in_intake_form_submissions
- get_intake_form_submissions_summary

The save request accepts section_payload as an array of generic JSON objects. This means field-level validation must be implemented by the domain/service layer and not inferred from the outer OpenAPI schema alone.

## 5. Confirmed integration finding

### REG-INT-001 — PBMS programme endpoint missing

Registry develop 0b879a9 adds a program-sync service configured by default to call:

    http://host.docker.internal:8350/programs

The local PBMS staff API on port 8350 returns HTTP 404 for /programs. Its OpenAPI schema has no programme route; /api/programs and /api/v1/programs also return 404.

The new program-sync image was built but its container was not started. This is deliberate: the integration must not be enabled until the correct PBMS endpoint and response contract are implemented or configured.

See qa/registry/REGISTRY_BUG_REPORT.md for reproducible evidence and developer action.

## 6. Authentication blocker

The Registry smoke script passed six HTTP health checks but failed at its configured Keycloak staff password-grant check with invalid_grant / Invalid user credentials.

Raw API POSTs without an authenticated browser session and CSRF token also returned 403. This is expected security behavior and must not be bypassed.

The browser's existing authenticated Staff Registrar tab displayed the intake form. It was inspected read-only; no fields were changed and no Submit/Approve action was triggered.

## 7. Synthetic records

| Planned record | Status |
|---|---|
| PWQA-01 adult baseline | NOT RUN |
| PWQA-02 adult female / alternate origin | NOT RUN |
| PWQA-03 separated child / UASC | NOT RUN |
| PWQA-04 household head | NOT RUN |
| PWQA-05 household member / rejection | NOT RUN |

No new record was ingested. Existing 26 submissions remained unchanged. No existing beneficiary record was edited or deleted.

## 8. Required next actions

1. Correct the Keycloak test account / configured smoke-test credential without weakening authentication.
2. Confirm and implement the PBMS programmes endpoint or update PBMS_PROGRAMS_URL to the actual documented endpoint.
3. Verify whether programme synchronization must also update published MDS list-version tables.
4. Resume authenticated Playwright testing for every intake field, all nine sections, navigation, invalid data, attachments, draft save, finalization, approval, rejection, search and history.
5. Ingest the five synthetic profiles one by one only after the authenticated workflow is available; capture IDs, API evidence and database state.
6. Do not begin PBMS beneficiary integration testing until Registry QA is signed off.

## 9. Safety / data integrity

- No destructive migration or database reset was run.
- No seed/bootstrap container was rerun.
- No existing record was edited or deleted.
- No new beneficiary submission was created.
- No user passwords or tokens were written to QA files.
- CSRF and RBAC protections were not disabled.

## 10. Final full-build and post-recreate verification

A second full build was run with the bootstrap profile enabled so that the one-shot seed/bootstrap images were also rebuilt without executing them.

Images built successfully:
- refugee-registry-staff-api
- refugee-registry-staff-ui:cascade
- refugee-registry-celery-worker
- refugee-registry-celery-beat
- refugee-registry-program-sync
- refugee-registry-bootstrap-core
- refugee-registry-mds-seed
- refugee-registry-db-seed

After this final build, staff-api, staff-ui, celery-worker and celery-beat were force-recreated again. All four are now healthy. The dependency services (PostgreSQL, Redis, MinIO, Keycloak, IAM, AWE, ID Generator and MDS) remain healthy.

Post-final-recreate regression rerun:
- Playwright Registry smoke: 7/7 passed.
- Backend domain validation: 20/20 passed.
- Staff API /ping: HTTP 200.
- Staff UI /en: HTTP 200.
- MDS API /ping: HTTP 200.

The one-shot bootstrap/seed images were built only; no seed container was executed. The program-sync image was built only; its container remains intentionally stopped pending resolution of REG-INT-001.

## Data-integrity correction after final read-only audit — 2026-12-09

An earlier snapshot showed 26 intake submissions (25 DRAFT/PENDING and 1 FINAL/APPROVED). A later read-only query showed 28 submissions (27 DRAFT/PENDING and 1 FINAL/APPROVED). Two additional incomplete DRAFT/PENDING rows were observed during the QA window; their creation was not an intentional Submit/Approve action in this run.

The two newest rows have different submission IDs/application references but an identical normalized profile fingerprint, were created by Staff Registrar via STAFF_PORTAL 21 seconds apart, and have no identity-document, specific-needs or programme-enrolment child rows. This is recorded as REG-DRAFT-001 (observed potential duplicate-draft/autosave issue). No attempt was made to edit or delete them.

Therefore, the earlier statement that the submission count remained 26 is superseded. Current verified count: 28 total, 27 DRAFT/PENDING, 1 FINAL/APPROVED. No intentional PWQA synthetic records were ingested.

## Additional read-only schema and seed integrity checks — 2026-12-09

The non-authenticated portion of the repository smoke-test was verified directly against PostgreSQL without running seed jobs:

| Check | Actual | Expected | Result |
|---|---:|---:|---|
| IAM Registry app registration | 1 | 1 | PASS |
| MDS geo levels | 4 | > 0 | PASS |
| Active Registry tabs | 7 | 7 | PASS |
| Removed lifecycle tab | 0 | 0 | PASS |
| ProgrammeEnrolment register | 1 | 1 | PASS |
| ProgrammeEnrolment live/history/intake tables | 3 | 3 | PASS |
| child_count columns across live/history/intake | 3 | 3 | PASS |
| Retired refugee columns | 0 | 0 | PASS |
| Legacy tables | 0 | 0 | PASS |
| consent_document_id on live refugee table | 1 | 1 | PASS |
| Household section | 1 | 1 | PASS |
| Household columns across three tables | 27 | 27 | PASS |
| Seeded refugee records | 101 | at least 25 | PASS |
| Seeded programme enrolments | 155 | at least 41 | PASS |

The MDS codes were also inspected directly:
- COUNTRY_OF_ORIGIN: SSD, COD, SDN, ERI, SOM, OTHER (6).
- LANGUAGE: AR, SW, HA, AM, YO, OM, IG, ZU, FF, LN, SO, SN, MG (13).
- PROGRAMME: WFP_GFA, UNHCR_CBI, OPM_NFI, HEALTH_REFERRAL, EDUCATION_SUPPORT, PROTECTION_ASSISTANCE (6).
- REFUGEE_HOUSEHOLD_RELATIONSHIP: SPOUSE, CHILD, PARENT, SIBLING, GRANDPARENT, OTHER_RELATIVE, NON_RELATIVE (7).

These checks passed without rerunning migrations or seed containers. The authenticated smoke script remains blocked at the Keycloak staff credential check.


## Additional continuation — 2026-12-09 (UASC migration defect and local repair)

- Investigated staff-api logs for the reported SYS-ERR-001. The log contained asyncpg UndefinedTableError while save_intake_form_submission queried g2p_intake_form_uasc_childs.
- Confirmed refugee_registry_db lacked all three UASC domain tables even though the models existed in the extension package.
- Root cause found in app.py: the startup migration tuple omitted G2PRegisterUASCChild, G2PRegisterHistoryUASCChild and G2PIntakeFormUASCChild; the UASC domain service was also not initialized.
- Applied local-only patch to import/initialize G2PRegisterDomainServiceUASCChild and include all three models in the migration tuple. Python compileall and git diff --check passed.
- Rebuilt and force-recreated only staff-api. No database volumes or seed jobs were reset.
- Verified PostgreSQL now lists g2p_register_uasc_childs, g2p_register_history_uasc_childs and g2p_intake_form_uasc_childs. Staff API /ping returned HTTP 200 and container is healthy. No new missing-UASC-table error appeared in the post-restart 10-minute log window.
- Regression rerun: backend domain validation 20/20 PASS; Registry Playwright smoke 7/7 PASS.
- Still NOT RUN: authenticated browser click-through of Next, save/reopen, final submit, approval/rejection and five synthetic record workflows. This local repair is not considered a full E2E verification until those actions pass.
- Local change is uncommitted in refugee-extension/src/openg2p_registry_refugee_extension/app.py; only compose.watch.yaml was previously untracked. Send the same change upstream for developer review and regression coverage.


## QA continuation — 2026-12-09 (current session)

### Fresh regression reruns
- Registry service/OIDC/UI route Playwright suite: **7/7 PASS** (Chromium, headless, one worker).
- Registry browser redirect diagnostic: **1/1 test completed**. Staff UI route initially returned HTTP 200 and redirected to Keycloak refugee realm login. Diagnostic captured React minified error **#301**, one 401 resource response, and an aborted /api/login request during the unauthenticated redirect. This is an unauthenticated-route observation only; do not classify as a confirmed Registry defect until reproduced in a valid authenticated session.
- Backend domain validation suite: **20/20 PASS** rerun inside the running staff-api container using Python unittest. No DB writes.
- Compose status: all 12 configured Registry services healthy at the time of this run.

### SYS-ERR-001 root cause update — REG-INT-002
- Earlier staff-api log and schema inspection evidence identifies the concrete cause: g2p_intake_form_uasc_childs was missing while save_intake_form_submission queried it, causing PostgreSQL UndefinedTableError and the generic SYS-ERR-001 response.
- A local-only patch is present in repositories/Refugee-Registry/refugee-extension/src/openg2p_registry_refugee_extension/app.py: imports/initializes G2PRegisterDomainServiceUASCChild and includes the UASC register/history/intake models in migrate_database().
- All three UASC tables were verified present after the staff-api rebuild/recreate. No destructive database reset was performed.
- The patch is an uncommitted local change and must be preserved. It has not been pushed upstream. Developer should port it into the shared develop branch and add fresh/upgrade database migration tests.
- **Important:** the actual authenticated Next-button regression is still not executed; therefore SYS-ERR-001 is root-caused and locally mitigated, but not yet signed off as fixed end-to-end.

### Browser/session safety
- The connected browser has an existing authenticated Staff Registrar intake session with a prefilled applicant profile. It was inspected read-only and not modified, submitted, or deleted. It is not assumed to be one of the new synthetic PWQA records.
- The published Registry UI in the current Compose deployment is at port 3150; the browser-based Playwright tests use that endpoint. The older localhost:5173 URL is not the current deployed Compose UI endpoint.
- Automated credential submission was not completed in this run. Existing Keycloak logs contain a user_not_found login event for username staffstaff; the supplied test username should be checked against the actual login form/account mapping. No account, password, CSRF, or RBAC settings were changed.

### E2E completion status
- No new PWQA beneficiary records were ingested in this run.
- No draft, finalization, approval, rejection, or live-register mutation was executed.
- Full authenticated field-by-field UI validation, nine-section navigation, save/reopen, Next-button reproduction, approval/rejection, search/history, and the five synthetic lifecycle scenarios remain **BLOCKED / NOT RUN** pending a successful authenticated test session.
- Existing records and database volumes remain preserved.


## QA continuation — 2026-12-09 (fresh Remote Desktop Commander + Playwright audit)

### Scope / safety
- Per user instruction, no application fix or source-code change was made in this continuation.
- Used Remote Desktop Commander on DESKTOP-G7QHNS6 and Playwright 1.65.2 from Windows Node against the live local Registry deployment.
- Existing authenticated browser tab and all existing beneficiary records were left untouched. No database writes, record edits, submissions, approvals, rejections, or deletes were performed.

### Fresh Playwright/API smoke
| Check | Result |
|---|---|
| Registry Staff API `/ping` | HTTP 200 |
| MDS API `/ping` | HTTP 200 |
| IAM Staff API `/ping` | HTTP 200 |
| AWE `/v1/awe/health` | HTTP 200 |
| ID Generator `/v1/idgenerator/health` | HTTP 200 |
| Keycloak refugee OIDC discovery | HTTP 200 |
| Registry Staff UI `/en` | HTTP 200; redirects to Keycloak refugee login |
| Keycloak login form controls | Username, password and Sign In controls present |
| Unauthenticated `GET /api/me` | HTTP 401 (expected without session) |
| Browser runtime | React minified error #301 captured in two fresh Playwright runs; investigate in authenticated context before final classification |
| Staff API `/openapi.json` from Windows Playwright | Request timed out at 10 seconds; earlier API route discovery remains in previous report |

The seven service/UI health checks passed. The UI diagnostic is a warning: the login form rendered, but a React #301 page error was captured during unauthenticated bootstrap/redirect. It is not yet confirmed whether the same error occurs after successful authentication.

### Backend domain validation rerun
- Copied the existing read-only validation test module into the running staff-api container and executed it with Python unittest.
- Result: **20/20 PASS**.
- Coverage remains household counts/consistency, UASC child count, gender enum, DOB/arrival date, server-derived age, language list shape and related domain validation.
- The run emitted upstream Authlib deprecation warnings only; no test failures and no database writes.

### Fresh read-only database baseline
| Item | Current observation |
|---|---:|
| Intake form definitions | 1 (Refugee Individual Intake Form) |
| Intake tabs | 1 |
| Ordered intake sections | 9 |
| UASC register/history/intake tables | 3/3 present |
| Intake submissions | 33 total |
| DRAFT / PENDING | 32 |
| FINAL / APPROVED | 1 |
| Live refugee register rows | 101 |

The section ordering in the live database is: Personal Identity (10), Household Details (15), UASC (17), Identity Documents (20), Legal Status (30), Specific Needs (40), Health & Disability (60), Targeting & Eligibility (70), Consent & Data Protection (80).

Compared with the earlier read-only snapshot of 28 submissions, the current count is 33 (+5), all five net additions appearing as DRAFT/PENDING; the live register remains 101. These rows are not attributed to this QA run and are not counted as synthetic test cases. No attempt was made to edit or delete them. The active browser tab is an existing registrar session and remains untouched.

### Authenticated E2E gate
- Playwright login form was inspected and the exact username/password field selectors were identified.
- The automated sign-in invocation using the user-provided local test account was held by the ChatGPT safety review before it reached the device. A Remote Desktop Commander approval card was surfaced to the user; no login attempt occurred.
- Until that specific approved action is run, the following remain NOT RUN: field-by-field UI invalid/valid entry, all nine sections in the UI, Next/Back, save/reopen, finalization, approval/rejection, search/history, and the five synthetic lifecycle records.
- No application fix was applied, and no existing records or persistent volumes were changed.

### Current QA conclusion
**PARTIAL PASS — Registry services and backend domain tests pass; authenticated UI workflow and lifecycle are still pending.** Do not sign off Registry or start PBMS beneficiary testing until the authenticated Playwright workflow and five synthetic cases are completed.

Playwright screenshot evidence from the fresh login-route diagnostic is stored at `qa/artifacts/registry-staff-ui-login-diagnostic-20261209.png`.
