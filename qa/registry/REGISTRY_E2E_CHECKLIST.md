# Refugee Registry — Complete E2E QA Checklist

Scope: Registry Staff UI, intake form, Registry Staff API, AWE approvals, persistence, search, documents and lifecycle.

Data policy: synthetic-only data. Prefix all names with PWQA and a unique run ID. Never edit existing demo records. Do not reset or delete database volumes.

Status: PASS = executed/passed; FAIL = executed/failed; BLOCKED = authentication/session dependency; NOT RUN = not yet executed.

## A. Environment, authentication and navigation

| ID | Test | Expected result | Status |
|---|---|---|---|
| REG-E2E-001 | Staff API /ping | HTTP 200 pong | PASS |
| REG-E2E-002 | Staff API /docs | Swagger UI HTTP 200 | PASS |
| REG-E2E-003 | Staff UI /en | HTTP 200 | PASS |
| REG-E2E-004 | Registrar sign-in | Valid registrar reaches Registry | BLOCKED |
| REG-E2E-005 | Invalid password | Login rejected | NOT RUN |
| REG-E2E-006 | Approver sign-in | Approver reaches task inbox | BLOCKED |
| REG-E2E-007 | Logout/back button | Protected pages not accessible after logout | NOT RUN |
| REG-E2E-008 | Home → Refugees → Form Submissions | Correct route and breadcrumb | NOT RUN |
| REG-E2E-009 | New Refugee | Fresh intake session created | NOT RUN |
| REG-E2E-010 | Refresh/back/forward | No silent data loss or duplicate submission | NOT RUN |
| REG-E2E-011 | Intake navigation | All nine sections reachable in correct order | NOT RUN |
| REG-E2E-012 | Register navigation | All eight tabs reachable in correct order | NOT RUN |

## B. Personal Identity — field-by-field

| ID | Field / scenario | Invalid data to try | Expected result | Status |
|---|---|---|---|---|
| REG-E2E-020 | Surname | Empty, whitespace, numeric-only, very long, HTML/script | Required rule and safe text handling | NOT RUN |
| REG-E2E-021 | Given names | Empty, whitespace, numeric-only, long, HTML/script | Required rule and safe text handling | NOT RUN |
| REG-E2E-022 | Gender | Unknown enum code | Only configured values accepted | PASS (backend enum test) |
| REG-E2E-023 | DOB estimated | Missing/contradictory boolean | Correct boolean behavior | NOT RUN |
| REG-E2E-024 | Date of birth | Malformed, impossible calendar date, future | Rejected with field-level error | PASS (schema malformed-date test); future backend test PASS |
| REG-E2E-025 | Age | Tamper client-supplied age | Age derived from DOB; client value ignored | PASS (backend test) |
| REG-E2E-026 | Place of birth | Number, markup, excessive length | Text-safe handling and sensible length | NOT RUN |
| REG-E2E-027 | Marital status | Unknown code | Codelist enforced | NOT RUN |
| REG-E2E-028 | Country of origin | Unknown code | Codelist enforced | NOT RUN |
| REG-E2E-029 | Nationality | Unknown code / origin mismatch | Valid codelist and documented mismatch behavior | NOT RUN |
| REG-E2E-030 | Preferred languages | Scalar, unknown code, blank list item | List and codelist enforced | PASS (backend list shape/blank tests) |
| REG-E2E-031 | Arrival date | Invalid/future date, before DOB | Invalid/future rejected; chronology checked | PASS (future backend test) |
| REG-E2E-032 | Current region | Unknown region | Only configured region accepted | NOT RUN |
| REG-E2E-033 | Current settlement | Settlement outside selected region; stale value after region change | Region/settlement consistency enforced | NOT RUN |
| REG-E2E-034 | Photo | Wrong MIME, oversized, empty, renamed executable | Safe type/size validation | NOT RUN |
| REG-E2E-035 | Next/back | Invalid and valid field values | Correct navigation and validation focus | NOT RUN |

## C. Household Details

| ID | Test | Expected result | Status |
|---|---|---|---|
| REG-E2E-040 | Household = No | Household fields hidden and stale values cleared | PASS (backend clearing test) |
| REG-E2E-041 | Household size 0/negative/decimal/text | Integer >= 1 when household = Yes | PASS (zero backend test) |
| REG-E2E-042 | Male count negative/decimal/text | Non-negative integer | PASS (negative backend test) |
| REG-E2E-043 | Female count negative/decimal/text | Non-negative integer | PASS (negative backend test) |
| REG-E2E-044 | Male + female > household size | Rejected | PASS |
| REG-E2E-045 | Children > household size or negative | Rejected | PASS |
| REG-E2E-046 | Head of household = Yes | Relationship-to-head cleared | PASS |
| REG-E2E-047 | Head = No, invalid relationship | Unsupported relationship rejected | PASS |
| REG-E2E-048 | Household phone malformed | Format/length validated or rules documented | NOT RUN |
| REG-E2E-049 | Household address markup/long value | Safe text handling | NOT RUN |
| REG-E2E-050 | Toggle Yes → No → Yes | No stale hidden values reappear | NOT RUN |

## D. Identity Documents, Legal Status, Specific Needs and UASC

| ID | Test | Expected result | Status |
|---|---|---|---|
| REG-E2E-060 | Document type unknown code | Codelist enforced | NOT RUN |
| REG-E2E-061 | Document number blank/duplicate/special chars | Required/uniqueness rules enforced | NOT RUN |
| REG-E2E-062 | Issue date malformed/future | Rejected | NOT RUN |
| REG-E2E-063 | Expiry date before issue date | Rejected or clearly warned | NOT RUN |
| REG-E2E-064 | Add/edit/remove multiple documents | Child rows persist against correct parent | NOT RUN |
| REG-E2E-065 | Legal status unknown code | Enum/codelist enforced | NOT RUN |
| REG-E2E-066 | RSD date malformed/future | Rejected | NOT RUN |
| REG-E2E-067 | Security screening read-only field | UI and API tampering rejected/ignored | NOT RUN |
| REG-E2E-068 | Specific need unknown category | Codelist enforced | NOT RUN |
| REG-E2E-069 | Need date and notes | Date and safe text validation | NOT RUN |
| REG-E2E-070 | Multiple specific needs | Add/edit/remove and persistence work | NOT RUN |
| REG-E2E-071 | UASC unsupported status | Enum enforced | NOT RUN |
| REG-E2E-072 | Child count decimal/negative/not-applicable | Whole non-negative integer; cleared when not applicable | PASS (backend tests) |

## E. Health, Targeting, Consent and Lifecycle

| ID | Test | Expected result | Status |
|---|---|---|---|
| REG-E2E-080 | Six Washington Group answers | Unsupported enum rejected | NOT RUN |
| REG-E2E-081 | Serious medical condition | Boolean only | NOT RUN |
| REG-E2E-082 | Programme unknown code | Codelist enforced | NOT RUN |
| REG-E2E-083 | Enrolment/exit date chronology | Invalid dates and exit-before-enrolment rejected | NOT RUN |
| REG-E2E-084 | Exit reason unknown code | Codelist enforced | NOT RUN |
| REG-E2E-085 | Consent boolean/date combinations | Consent rules enforced | NOT RUN |
| REG-E2E-086 | Consent date malformed/future | Rejected | NOT RUN |
| REG-E2E-087 | Partner consent scalar/blank/unknown | List and codelist enforced | NOT RUN |
| REG-E2E-088 | Consent document upload invalid MIME/size | Safe validation | NOT RUN |
| REG-E2E-089 | Lifecycle fields tampering | Controlled/read-only values cannot be changed | NOT RUN |
| REG-E2E-090 | Last updated metadata | Correct actor and timestamp after save/approval | NOT RUN |

## F. Draft, submit, approval, rejection and persistence

| ID | Test | Expected result | Status |
|---|---|---|---|
| REG-E2E-100 | Save draft | Draft ID returned and fields persist | NOT RUN |
| REG-E2E-101 | Reopen draft | All saved values restored | NOT RUN |
| REG-E2E-102 | Submit incomplete form | Blocked with field-level messages | NOT RUN |
| REG-E2E-103 | Submit valid form | Exactly one pending approval item | NOT RUN |
| REG-E2E-104 | Double-click/retry Submit | No duplicate submission/task | NOT RUN |
| REG-E2E-105 | Registrar self-approval | RBAC separation enforced if policy requires | NOT RUN |
| REG-E2E-106 | Approver task inbox | Correct task and applicant summary displayed | NOT RUN |
| REG-E2E-107 | Approve submission | Exactly one live Refugee record created | NOT RUN |
| REG-E2E-108 | Reject with reason | Rejected state and reason persisted; no live record | NOT RUN |
| REG-E2E-109 | Double-click/replay approval | No duplicate approval or live record | NOT RUN |
| REG-E2E-110 | Reopen approved record | All fields and child rows preserved | NOT RUN |
| REG-E2E-111 | Search synthetic surname/ID | Correct record returned | NOT RUN |
| REG-E2E-112 | Edit approved record | Change request and approval policy followed | NOT RUN |
| REG-E2E-113 | Record history | Before/after, actor and timestamps auditable | NOT RUN |
| REG-E2E-114 | Duplicate detection | Similar synthetic profile flagged by configured threshold | NOT RUN |
| REG-E2E-115 | Concurrent submission | No duplicate functional ID or lost update | NOT RUN |

## G. Five synthetic end-to-end records

Use a unique run prefix such as PWQA-20261208-<runid>. No real beneficiary data.

| Record | Scenario | Key coverage | Workflow |
|---|---|---|---|
| PWQA-01 | Adult baseline, South Sudan origin | Core fields, dates and codelists | Submit → approve |
| PWQA-02 | Adult female, DRC origin | Different language/marital selections and search | Submit → approve |
| PWQA-03 | Minor / separated child | DOB-derived age, UASC and child count | Submit → approve |
| PWQA-04 | Household head | Household size/member counts and head relationship | Submit → approve |
| PWQA-05 | Household member | Relationship-to-head, household consistency and consent | Submit → reject with reason |

For every record capture the intake session/submission ID, registrar, timestamp, final state, approver/rejector, generated RF- ID (approved only), screenshots, API response, database persistence and browser console/network errors.

## H. Evidence collected in this run

- Registry Staff API /ping: HTTP 200.
- Registry Staff API /docs: HTTP 200.
- Staff UI /en: HTTP 200; current form DOM was readable.
- Registry OpenAPI: HTTP 200; save/finalize/approve/reject/search and AWE task routes exist.
- 20 backend domain-validation tests passed inside the live staff-api container; no database writes.
- Raw API calls without an authenticated CSRF token returned 403 CSRF token missing or invalid. This is expected security behavior, not a bug.
- Authenticated UI submit/approval and five-record ingestion were not executed.

## I. Completion gate

Registry E2E is not complete until all sections are traversed in headed Chromium, invalid values are rejected in browser and backend, five synthetic records are traced through submission and approval/rejection, and search/history/database state matches. Preserve screenshots, traces, API payloads and DB assertions in the final report.

## Continuation run — 2026-12-09

### Deployment/update
- Upstream REFUGEE-SYSTEM/Refugee-Registry develop fast-forwarded from 9f9a2ac to 0b879a9 (three commits).
- Preserved the untracked local compose.watch.yaml.
- docker compose config --quiet passed.
- Built images: refugee-registry-staff-api, refugee-registry-celery-worker, refugee-registry-celery-beat, refugee-registry-staff-ui:cascade, and refugee-registry-program-sync.
- Force-recreated only staff-api, celery-worker, celery-beat and staff-ui; all four reported healthy after restart.
- Did not start program-sync: its configured PBMS endpoint currently returns HTTP 404 (see bug report). This avoids enabling a nonfunctional integration.
- Database, Redis and MinIO volumes were not reset. Bootstrap/seed one-shot containers were not rerun.

### Executed tests
| Test group | Result | Evidence |
|---|---:|---|
| Registry Playwright service/UI smoke | 7/7 PASS | qa/reports/playwright/module-checklist-results.md |
| Backend domain validation | 20/20 PASS | qa/registry/test_domain_validation.py, executed in rebuilt staff-api container |
| Staff UI, Staff API, MDS, IAM, AWE, IDGen, Keycloak health | PASS | Playwright checks and HTTP smoke |
| Registry OpenAPI route discovery | PASS | Render, save, finalize, approve, reject, get and search intake endpoints exist |
| Intake form seed structure | PASS for read-only checks | 1 form, 1 tab, 9 ordered sections |
| MDS codelist seed spot-check | PASS for read-only checks | PROGRAMME 6; COUNTRY_OF_ORIGIN 6; LANGUAGE 13; REFUGEE_HOUSEHOLD_RELATIONSHIP 7 |
| PBMS /programs integration | FAIL | HTTP 404; do not enable sync |
| Authenticated save/finalize/approve/reject | BLOCKED | configured demo staff credential in smoke script rejected by Keycloak (invalid_grant); raw unauthenticated POSTs are CSRF-rejected |
| Five synthetic record workflows | NOT RUN | no authenticated end-to-end interaction available |

### Existing data baseline
- g2p_intake_form_submissions: 26 rows before/after this run.
- Status breakdown observed: 25 DRAFT/PENDING and 1 FINAL/APPROVED.
- Existing records were not edited or deleted.
- No new intake submission was created.
- The browser had an authenticated Staff Registrar tab displaying the intake form and its nine sections, but no fields were changed and no Submit/Approve action was triggered.

### Intake form implementation observations
- The OpenAPI contract exposes save, finalize, approve, reject, get and search endpoints.
- section_payload is represented in the request contract as an array of generic JSON objects; field-level type/range/enum rules therefore require backend service validation in addition to UI validation.
- The existing 20-test domain suite covers key household, UASC, enum, date and language cases. It does not cover every visible field or the full authenticated submission lifecycle.
- Do not treat this run as complete Registry E2E sign-off.

## Additional data-integrity observation — 2026-12-09

- Initial submission baseline: 26 (25 DRAFT/PENDING, 1 FINAL/APPROVED).
- Final read-only count: 28 (27 DRAFT/PENDING, 1 FINAL/APPROVED).
- Two additional incomplete DRAFT/PENDING submissions were observed, created by Staff Registrar / STAFF_PORTAL 21 seconds apart with identical normalized profile fingerprints and separate submission IDs.
- This is tracked as REG-DRAFT-001 in REGISTRY_BUG_REPORT.md. Root cause is not yet confirmed; possible autosave/retry/session duplication.
- No deliberate Submit/Approve action was performed in this run. Do not delete the two rows pending owner review.
- Five planned PWQA records remain NOT RUN; the two observed drafts are not counted as intentional test records.


## Additional continuation — local intake error investigation (2026-12-09)

- Reproduced the relevant backend failure in staff-api logs: save_intake_form_submission queried missing relation g2p_intake_form_uasc_childs and raised asyncpg UndefinedTableError. This is a confirmed root cause candidate for the reported SYS-ERR-001 on Next.
- Identified migration omission in refugee-extension/src/openg2p_registry_refugee_extension/app.py: UASC register/history/intake models were not included in migrate_database(), and UASC domain service was not initialized.
- Applied a local-only app.py repair: imported and initialized G2PRegisterDomainServiceUASCChild and added G2PRegisterUASCChild, G2PRegisterHistoryUASCChild, G2PIntakeFormUASCChild to the startup migration tuple.
- Rebuilt and force-recreated only staff-api; no persistent volumes were reset.
- Verified PostgreSQL now contains g2p_register_uasc_childs, g2p_register_history_uasc_childs and g2p_intake_form_uasc_childs; Staff API /ping returned HTTP 200.
- Still NOT RUN: authenticated Next-button reproduction, save/reopen, submit, approval/rejection, and five planned synthetic record workflows. Do not mark Registry E2E complete until those pass.


## Fresh Playwright / Remote Desktop Commander pass — 2026-12-09

| Check | Latest status | Evidence |
|---|---|---|
| Staff API /ping | PASS | HTTP 200 |
| MDS API /ping | PASS | HTTP 200 |
| IAM Staff API /ping | PASS | HTTP 200 |
| AWE health | PASS | HTTP 200 |
| ID Generator health | PASS | HTTP 200 |
| Keycloak refugee OIDC metadata | PASS | HTTP 200 |
| Staff UI route | PASS with warning | HTTP 200, redirects to refugee realm login |
| Keycloak login controls | PASS | Username/password inputs and Sign In button rendered |
| Unauthenticated API session check | Expected 401 | GET /api/me without session |
| React runtime on unauthenticated bootstrap | WARN / REG-UI-002 | React minified error #301 reproduced in two fresh Playwright contexts |
| Backend domain validation | PASS | 20/20 unittest cases |
| UASC table presence | PASS | 3 of 3 register/history/intake tables exist |
| Current submission/live-register baseline | OBSERVED | 33 submissions (32 DRAFT/PENDING, 1 FINAL/APPROVED); 101 live refugees |

Authenticated test execution remains pending approval of the Playwright sign-in action surfaced by Remote Desktop Commander. Do not touch the existing browser registrar session. The five synthetic PWQA scenarios remain NOT RUN. No application source was changed in this continuation.
