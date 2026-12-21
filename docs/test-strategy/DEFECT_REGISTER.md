# REFUGEE-SYSTEM — Defect and Risk Register

**Evidence baseline:** 2026-12-18
**Status:** Initial consolidated register. Verify against live environment before changing any item.
**Companions:** [Master Test Plan](MASTER_TEST_PLAN.md) · [Coverage Matrix](TEST_COVERAGE_MATRIX.md) · [QA Guidebook](REFUGEE_SYSTEM_QA_GUIDEBOOK.md)

## 1. Classification and severity

- **DEFECT:** reproducible behavior violates an agreed requirement.
- **BLOCKER:** prerequisite prevents safe/correct execution.
- **RISK / OBSERVATION:** potentially unsafe or inconsistent state requiring owner review.
- **HISTORICAL FIX / VERIFY:** prior fix was reported; current deployed/upstream state must be verified.

Severity: **Critical** = unauthorized financial action, data loss/corruption, privacy breach or critical outage; **High** = critical workflow unavailable or integrity/security control may be bypassed; **Medium** = material feature failure with workaround; **Low** = cosmetic/documentation issue. Ratings below are provisional pending owner triage.

## 2. Open failures and blockers

### DEF-REG-010 — Isolated Registry staff session cannot reach Form Submissions

| Field | Value |
|---|---|
| Type | BLOCKER / suspected authentication or session defect |
| Coverage | Registry / REG-010 |
| Severity / priority | High / P1 (provisional) |
| First recorded | 2026-12-18 |
| Status | OPEN — retest required |
| Evidence | Isolated Playwright login attempt returned to Keycloak when opening Form Submissions; direct-grant smoke check returned invalid_user_credentials |
| Impact | Blank intake shell and authenticated Registry workflows cannot be signed off |
| Owner | Identity / Registry service owner |

**Reproduction:** open Registry in a clean Playwright context; authenticate with approved synthetic staff account; navigate to Form Submissions; observe whether submissions view renders or redirects to Keycloak.

**Expected:** authenticated staff user reaches authorized submissions view.
**Actual:** prior isolated run redirected to Keycloak; account credential validity was not established.
**Retest:** verify account and credential through secure identity process; rerun REG-010 and RBAC checks. Never store credentials in Git, logs or this register. Do not create/edit/submit/approve/delete existing refugee records during diagnosis.

### DEF-HUB-001 — Staff Portal Hub launcher not visible in isolated context

| Field | Value |
|---|---|
| Type | Failed UI check / behavior mismatch |
| Coverage | Hub / HUB-001 |
| Severity / priority | Medium / P2 (provisional) |
| First recorded | 2026-12-18 |
| Status | OPEN — intended route policy must be confirmed |
| Evidence | Isolated Playwright context redirected to Keycloak before six launcher tiles could be inspected |
| Impact | Public landing behavior and authenticated launcher behavior are not distinguished |
| Owner | Staff Portal Hub / Identity owner |

Source comments in App.tsx describe the landing page as public, while AuthProvider configures Keycloak with `onLoad: "login-required"` for every route. This is a mismatch to investigate, not a confirmed product defect until the intended policy is agreed.

**Expected:** route behavior matches approved public/authenticated access policy.
**Actual:** isolated context redirected to Keycloak.
**Retest:** confirm policy; test public route separately from authenticated launcher route; capture six tiles in a valid session.

### DEF-HUB-002 — Launcher destination validation could not execute

| Field | Value |
|---|---|
| Type | Blocked validation / failed checklist row |
| Coverage | Hub / HUB-002 |
| Severity / priority | Medium / P2 (provisional) |
| First recorded | 2026-12-18 |
| Status | OPEN — retest required |
| Evidence | No launcher tiles available in isolated context due to Keycloak redirect |
| Impact | Configured application destinations were not validated |
| Owner | Staff Portal Hub owner |

**Expected:** each configured tile is an approved HTTP(S) URL and opens the intended application.
**Actual:** links were not rendered in the test context.
**Retest:** after HUB-001 policy is resolved, assert all six destinations, protocol, host and route. Do not blindly open untrusted destinations.

### BLK-PBMS-001 — Odoo admin login unavailable to RBAC harness

| Field | Value |
|---|---|
| Type | BLOCKER |
| Coverage | PBMS / PBMS-005 |
| Severity / priority | High / P1 (provisional) |
| First recorded | 2026-12-18 |
| Status | OPEN — approved access path required |
| Evidence | RBAC harness could not authenticate to Odoo XML-RPC as admin using its default test credential |
| Impact | Live approval/denial workflow and role separation tests did not execute |
| Owner | PBMS / Identity owner |

**Next:** verify dedicated QA account and authentication path through secure channel. Do not change passwords or bypass SSO as a workaround. Keep status BLOCKED until approved account works.

## 3. Security and data-integrity risks

### RISK-PBMS-001 — Admin role overlaps editor and approver permissions

| Field | Value |
|---|---|
| Type | RBAC / separation-of-duties observation |
| Coverage | PBMS / PBMS-005 |
| Severity / priority | High / P1 (provisional) |
| First recorded | 2026-12-18 |
| Status | OPEN — policy review required |
| Evidence | Read-only role inspection showed admin with Program Super Administration plus enrolment and disbursement approval groups |
| Impact | One identity may configure programmes and approve financial actions, contrary to expected maker-checker separation |
| Owner | PBMS product owner / security owner |

**Next:** obtain approved role matrix/SoD policy; compare staff, Alex and admin permissions; test maker-checker using dedicated identities. Do not use admin for financial approvals until policy owner confirms it is allowed.

### RISK-PBMS-002 — Ownership of test-like active programmes unknown

| Field | Value |
|---|---|
| Type | Data ownership / cleanup risk |
| Coverage | PBMS / PBMS-006 |
| Severity / priority | Medium / P2 |
| First recorded | 2026-12-18 |
| Status | OPEN — ownership confirmation required |
| Evidence | Four active programmes observed: two expected seeds and two test-like names, `wye#2i319-` and `benefits_Program_02_Ak` |
| Impact | Further tests or cleanup could affect another user's data |
| Owner | PBMS data owner |

**Next:** identify creator, creation time and owning test run. Preserve both records until ownership is confirmed; do not modify/delete during audit.

### RISK-PBMS-003 — Negative entitlement values previously observed

| Field | Value |
|---|---|
| Type | Data integrity / business-rule observation |
| Coverage | PBMS / PBMS-006 |
| Severity / priority | High / P1 (provisional) |
| First recorded | Earlier PBMS inspection; exact evidence/date to recover |
| Status | OPEN — reproduce and quantify |
| Evidence | Prior QA notes reported negative entitlement values; current continuation report does not include row-level evidence or approved business rule |
| Impact | Invalid benefit calculations or disbursement amounts if values propagate |
| Owner | PBMS domain owner |

**Next:** recover affected entity IDs from safe evidence, inspect read-only, clarify whether negative values are valid adjustments, and add boundary tests. Do not edit rows or initiate payment based on these values.

### RISK-BRG-001 — Financial E2E requires disposable-ledger gate

| Field | Value |
|---|---|
| Type | Operational safety risk |
| Coverage | Bridge / BRG-006 |
| Severity / priority | High / P1 |
| First recorded | 2026-12-18 |
| Status | CONTROL REQUIRED before repeat execution |
| Evidence | Prior controlled run processed three synthetic beneficiaries; 3/3 simulator disbursements reconciled, zero reversals; records remain as QA evidence |
| Impact | Repeat runs may create persistent/duplicate effects without ledger and idempotency controls |
| Owner | Bridge / PBMS integration owner |

**Next:** confirm simulator endpoint, test ledger, unique run IDs, idempotency and retention/cleanup policy before repeating. Never route to a real bank.

### OBS-PBMS-004 — Possible unsaved programme configuration form

| Field | Value |
|---|---|
| Type | Observation |
| Coverage | PBMS / PBMS-006 |
| Severity / priority | Low / P3 |
| First recorded | 2026-12-18 |
| Status | VERIFY if still present |
| Evidence | Browser tab showed `Flood_Relief_Cash_Program`; read-only persisted programme query did not show this mnemonic |
| Impact | Unsaved UI state may be mistaken for persisted data |
| Owner | PBMS QA / data owner |

**Next:** inspect only if still relevant; do not save or discard without the form owner's instruction.

## 4. Historical fix — verify current state

### HIST-REG-INT-002 — UASC intake migration tables

| Field | Value |
|---|---|
| Type | Historical defect / local fix reported |
| Module | Registry |
| Status | VERIFY deployed and upstream state |
| Evidence | Earlier QA notes reported missing UASC intake tables causing UndefinedTableError; a local-only app.py migration/startup fix was applied and tables verified locally |
| Risk | Local-only fix may not exist in upstream develop or current deployment |

**Next:** inspect current develop commit, migration history and deployed schema; confirm fix is upstream and in running stack. Do not assume historical local repair is an upstream fix.

## 5. Passed evidence / regression targets

| ID | Area | Reported result | Treatment |
|---|---|---|---|
| EVID-SPAR-001 | SPAR synthetic mapper lifecycle | Link, duplicate rejection, resolve, update and unlink passed; mapping unlinked in cleanup | Keep regression test; rerun on current deployment |
| EVID-BRG-001 | Bridge simulator E2E | Three synthetic beneficiaries; 3/3 reconciled; zero reversals | Retain QA evidence; verify ledger gate before rerun |
| EVID-DASH-001 | Dashboard shell smoke | 29 API checks, PII-safe responses, expected 404s, port checks, no password leakage in logs | Extend to semantic aggregation/reconciliation |
| EVID-HUB-BUILD-001 | Hub production build | TypeScript/Vite build passed; lint zero errors and one non-blocking Fast Refresh warning | Keep build in CI |
| EVID-PBMS-UNIT-001 | PBMS cash/bank unit tests | 4/4 passed in reported run | Confirm exact command and retain CI evidence |

## 6. Defect lifecycle

```mermaid
flowchart TD
 A[Failure / observation] --> B[Capture ID, time, environment and evidence]
 B --> C{Reproducible requirement violation?}
 C -- Yes --> D[DEFECT]
 C -- No --> E{Prerequisite unavailable?}
 E -- Yes --> F[BLOCKER]
 E -- No --> G[RISK / OBSERVATION]
 D --> H[Assign owner, severity and priority]
 F --> H
 G --> H
 H --> I[Owner investigates / fixes / decides]
 I --> J[Targeted retest]
 J --> K{Pass with evidence?}
 K -- Yes --> L[Close / verify resolution]
 K -- No --> D
```

For every retest, record defect and coverage IDs, fixed commit/config version, deployment run, test data run ID, exact steps, sanitized before/after evidence, regression tests, status, date and reviewer.

## 7. Update log

| Date | Change |
|---|---|
| 2026-12-21 | Initial register consolidated from 2026-12-18 QA report, module checklist and prior Registry/PBMS observations |
