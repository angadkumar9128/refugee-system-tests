# REFUGEE-SYSTEM — Test Coverage Matrix

**Evidence baseline:** checklist generated 2026-12-18T11:32:28Z.
**Status:** Phase 1 master coverage audit executed 2026-12-21; Phase 2 static/unit audit partially executed 2026-12-21; Phase 3 read-only API/contract subset executed 2026-12-21. See [Phase 1 report](../../qa/reports/PHASE_1_MASTER_QA_COVERAGE_AUDIT_2026-12-21.md), [Phase 2 report](../../qa/reports/PHASE_2_STATIC_ANALYSIS_UNIT_TEST_AUDIT_2026-12-21.md) and [Phase 3 report](../../qa/reports/PHASE_3_API_CONTRACT_NEGATIVE_TESTS_2026-12-21.md). Manual authentication, RBAC, traceability, dependency-complete unit tests and protected-endpoint authorization follow-ups remain open.
**Companions:** [Master Test Plan](MASTER_TEST_PLAN.md) · [Defect Register](DEFECT_REGISTER.md) · [QA Guidebook](REFUGEE_SYSTEM_QA_GUIDEBOOK.md)

## 1. Status definitions

| Status | Meaning |
|---|---|
| PASSED | Executed successfully with current, reviewable evidence |
| FAILED | Executed and contradicted expected behavior |
| MANUAL | Human-led test required; this is not a pass |
| BLOCKED | Missing prerequisite prevents safe/correct execution |
| SKIPPED | Intentionally not executed; reason required |
| NOT RUN | No current execution evidence |
| NEEDS AUDIT | Scope, requirement, evidence or status must be verified |

## 2. Baseline summary

The saved checklist contains **41 checks: 27 PASSED, 3 FAILED, 11 MANUAL**. A separate focused module run in the continuation report recorded 27 passed and 0 failed; that run had a different scope. Do not combine these into one pass percentage.

| Module | Passed | Failed | Manual | Total |
|---|---:|---:|---:|---:|
| Registry | 7 | 1 | 3 | 11 |
| PBMS | 4 | 0 | 5 | 9 |
| SPAR | 6 | 0 | 1 | 7 |
| G2P Bridge | 6 | 0 | 1 | 7 |
| Staff Portal Hub | 0 | 2 | 0 | 2 |
| Dashboards | 4 | 0 | 0 | 4 |
| CI/CD Monitor | 0 | 0 | 1 | 1 |
| **Total** | **27** | **3** | **11** | **41** |

## 3. Module coverage

### Registry

| ID | Capability | Level | Evidence / test | Baseline | Next action |
|---|---|---|---|---|---|
| REG-001 | Staff API health | API | Playwright checklist | PASSED | Recheck current deployment |
| REG-002 | Master Data API health | API | Playwright checklist | PASSED | Recheck current deployment |
| REG-003 | IAM Staff API health | API | Playwright checklist | PASSED | Recheck current deployment |
| REG-004 | AWE health | API | Playwright checklist | PASSED | Verify workflow readiness/callback |
| REG-005 | ID Generator health | API | Playwright checklist | PASSED | Add uniqueness tests |
| REG-006 | Keycloak refugee realm OIDC metadata | API/contract | Playwright checklist | PASSED | Verify issuer/endpoints |
| REG-007 | Staff UI redirects to Keycloak | UI/auth | Playwright checklist | PASSED | Redirect does not prove login |
| REG-008 | Staff login, RBAC, registration, edit, search, documents | Manual/E2E | Manual checklist | MANUAL | Verify role-specific accounts and isolated data |
| REG-009 | Register tabs, codelists, household validation, persistence | UI/integration | Manual checklist | MANUAL | Synthetic data and read-only persistence checks |
| REG-010 | Open submissions and blank intake shell | UI | Playwright checklist | FAILED | Isolated staff session redirected to Keycloak; DEF-REG-010 |
| REG-011 | Field validation, save/resume, submit, AWE decision, RF update | E2E | Manual checklist | MANUAL | Gate on verified auth and dedicated synthetic record |

### PBMS

| ID | Capability | Level | Evidence / test | Baseline | Next action |
|---|---|---|---|---|---|
| PBMS-001 | Staff API health | API | Playwright checklist | PASSED | Recheck current endpoint |
| PBMS-002 | Staff API OpenAPI | Contract | Playwright checklist | PASSED | Add schema compatibility baseline |
| PBMS-003 | Odoo login page loads | UI | Playwright checklist | PASSED | Does not prove authenticated access |
| PBMS-004 | Login controls/application identity | UI | Playwright checklist | PASSED | Verify current SSO |
| PBMS-005 | Odoo SSO, role menus, approval permissions | UI/RBAC | Manual checklist | MANUAL | Review role matrix and SoD |
| PBMS-006 | Programmes, eligibility and entitlement | Unit/UI/API | Manual checklist; separate unit evidence | MANUAL | Add boundary/negative entitlement tests |
| PBMS-007 | Registry integration, enrolment, cycle, status | Integration | Manual checklist | MANUAL | Synthetic beneficiary and reconciliation |
| PBMS-008 | Disbursement tabs, status and funds summary | UI/integration | Manual checklist | MANUAL | Simulator-only cycle |
| PBMS-009 | Approval audit and PBMS-to-Bridge | Integration/E2E | Manual checklist | MANUAL | Audit actor, idempotency and totals |

### SPAR

| ID | Capability | Level | Evidence / test | Baseline | Next action |
|---|---|---|---|---|---|
| SPAR-001 | Mapper API health | API | Playwright checklist | PASSED | Recheck current deployment |
| SPAR-002 | Mapper link/resolve/update/unlink routes | API/contract | Playwright checklist | PASSED | Add negative contract cases |
| SPAR-003 | Beneficiary Portal API health | API | Playwright checklist | PASSED | Recheck current deployment |
| SPAR-004 | Beneficiary Portal OpenAPI | Contract | Playwright checklist | PASSED | Version and compare schema |
| SPAR-005 | Synthetic mapping lifecycle and duplicate rejection | API/integration | Playwright checklist | PASSED | Retain run ID and cleanup evidence |
| SPAR-006 | Beneficiary auth, account and address journeys | UI/manual | Manual checklist | MANUAL | Dedicated synthetic credentials |
| SPAR-007 | Mapper and Beneficiary Swagger UI | UI smoke | Playwright checklist | PASSED | Recheck current deployment |

### G2P Bridge

| ID | Capability | Level | Evidence / test | Baseline | Next action |
|---|---|---|---|---|---|
| BRG-001 | Partner API health | API | Playwright checklist | PASSED | Recheck deployment |
| BRG-002 | Example Bank simulator health | API | Playwright checklist | PASSED | Verify simulator before writes |
| BRG-003 | Partner disbursement/status/control/MT940 routes | API/contract | Playwright checklist | PASSED | Add state-transition assertions |
| BRG-004 | Bank funds/block/payment/statement routes | API/contract | Playwright checklist | PASSED | Simulator only |
| BRG-005 | Malformed partner requests rejected | API negative | Playwright checklist | PASSED | Expand validation/auth cases |
| BRG-006 | Envelope, SPAR resolution, bank dispatch, worker, MT940 | Integration/E2E | Checklist manual; separate 3-beneficiary E2E reconciled 3/3 | MANUAL | Verify ledger and rerun scope |
| BRG-007 | Bridge and Example Bank Swagger UI | UI smoke | Playwright checklist | PASSED | Recheck deployment |

### Staff Portal Hub

| ID | Capability | Level | Evidence / test | Baseline | Next action |
|---|---|---|---|---|---|
| HUB-001 | Portal shell and six tiles render | UI | Playwright checklist | FAILED | Confirm public vs authenticated route policy |
| HUB-002 | Tile destinations are valid HTTP(S) URLs | UI/config | Playwright checklist | FAILED | Validate six links after auth behavior is resolved |

### Dashboards

| ID | Capability | Level | Evidence / test | Baseline | Next action |
|---|---|---|---|---|---|
| DASH-001 | Registry/PBMS/Bridge KPI/chart APIs return valid PII-safe JSON | API/privacy | Playwright checklist; dashboard smoke reported 29 API checks | PASSED | Add semantic aggregation and suppression tests |
| DASH-002 | Registry dashboard UI and health | UI | Playwright checklist | PASSED | Filters, empty states, refresh |
| DASH-003 | PBMS dashboard UI and health | UI | Playwright checklist | PASSED | Reconcile programme/cycle values |
| DASH-004 | Bridge dashboard UI and health | UI | Playwright checklist | PASSED | Reconcile totals to Bridge/simulator |

### CI/CD and QA framework

| ID | Capability | Level | Evidence / test | Baseline | Next action |
|---|---|---|---|---|---|
| CICD-001 | Published report viewer displays workflow status | UI/manual | Playwright checklist | MANUAL | Configure URL only if viewer exists |
| CICD-002 | Upstream sync selects intended branches and preserves local work | Workflow | GitHub Actions | NEEDS AUDIT | Inspect branch matrix and safety |
| CICD-003 | Changed services rebuild/restart safely | Workflow/integration | Deployment run #25 | NEEDS AUDIT | Verify path detection and health gates |
| CICD-004 | Workflow failure, timeout and retry behavior | Workflow | Workflow history | NEEDS AUDIT | Add controlled failure simulation |
| QA-001 | TypeScript compilation and test discovery | Static | Playwright package | NEEDS AUDIT | Run tsc and test --list |
| QA-002 | Checklist reporter emits Markdown and JSON | Unit/component | Reporter implementation | NEEDS AUDIT | Test status mapping and reporter |
| QA-003 | Business writes are single-shot | Unit/integration | submit-safely helper | NEEDS AUDIT | Prove no retry on POST/approval/payment |
| QA-004 | Synthetic data uniqueness and privacy | Unit/data | synthetic-refugees.ts and cohort files | NEEDS AUDIT | Verify generator and synthetic provenance |
| QA-005 | Evidence retention/redaction | Process/security | Reports and artifacts | NEEDS AUDIT | Review screenshots, traces, HTML and retention |

## 4. Cross-service data lineage

| Boundary | Producer → consumer | Required assertions | Baseline |
|---|---|---|---|
| Identity | Registry → PBMS | Stable ID, status, eligibility fields, no duplicate beneficiary | NEEDS AUDIT |
| Financial address | SPAR → PBMS/Bridge | Correct mapping, uniqueness, lifecycle, no cross-person leakage | PARTIAL — SPAR mapper lifecycle passed |
| Enrolment | PBMS → PBMS store / Registry reference | Eligibility, entitlement precision, ownership, audit | MANUAL |
| Payment instruction | PBMS → Bridge | Beneficiary, amount, currency, programme, idempotency | MANUAL |
| Payment execution | Bridge → Example Bank simulator | Funds check/block, dispatch, callback, statement | PARTIAL — prior 3-record simulator run |
| Reconciliation | Simulator/Bridge → PBMS/analytics | Counts, totals, statuses, reversals, exceptions | NEEDS AUDIT |
| Analytics | Service stores/Superset → dashboards | Aggregates match source, PII suppressed, filters preserve totals | PARTIAL — smoke passed; semantic reconciliation open |

## 5. Phase 1 audit checklist

- [ ] Verify repository/service inventory against the live environment.
- [ ] Enumerate UI routes, user roles and permissions.
- [ ] Enumerate API routes and OpenAPI schemas.
- [ ] Inventory database entities, migrations, queues, workers and scheduled jobs.
- [ ] Map requirements to stable IDs and acceptance criteria.
- [ ] Map unit/API/contract/integration/UI/E2E/manual tests to matrix rows.
- [ ] Identify uncovered high-risk behavior, duplicate and stale tests.
- [ ] Verify every PASSED/FAILED status against dated evidence.
- [ ] Add risk, owner, dependencies, data and cleanup plan to critical rows.
- [ ] Review Registry → SPAR → PBMS → Bridge → simulator → dashboards lineage.
- [ ] Review RBAC and separation-of-duties policy.
- [ ] Review test-data privacy, retention and simulator safety.
- [ ] Baseline approved matrix and record audit completion.

## 6. Update log

| 2026-12-21 | Phase 1 audit executed; detailed dated report saved in qa/reports. Inventory complete with manual and traceability follow-ups open. |

| Date | Update |
|---|---|
| 2026-12-21 | Initial companion matrix created from 2026-12-18 checklist and continuation report; full requirement inventory remains open |


## 7. Phase 2 static analysis and unit-test audit

**Date:** 2026-12-21  
**Report:** [Phase 2 Static Analysis and Unit-Test Audit](../../qa/reports/PHASE_2_STATIC_ANALYSIS_UNIT_TEST_AUDIT_2026-12-21.md)  
**Overall status:** PARTIAL - successful test subset, with dependency/runtime blockers and authenticated Hub verification open.

| Check | Result |
|---|---|
| Python AST syntax scan | 497 files; 0 syntax errors |
| Staff Portal Hub TypeScript | PASSED |
| Staff Portal Hub Oxlint | 0 errors; 1 Fast Refresh warning |
| Registry household validation | 11 passed |
| Dashboard API unit subset | 36 passed |
| CI/CD Monitor unit tests | 11 passed; 5 subtests |
| Hub launcher Playwright | 2 failed before authentication; sign-in form shown, launcher not evaluated |
| Additional Registry/Bridge/PBMS/SPAR suites | BLOCKED / NOT VERIFIED due to missing dependencies, runtime or test tooling |

**Key follow-ups:** authenticated Hub launcher and destinations; dependency-complete Registry/Bridge/SPAR/PBMS unit execution; PBMS Odoo test harness; rerun PBMS cash/bank config after WSL stabilizes. No live container dependencies were installed and no business writes were performed.

## 8. Update log

| Date | Update |
|---|---|
| 2026-12-21 | Phase 2 partial audit recorded; see dated report. Phase 2 exit criteria remain unmet. |


## 9. Phase 3 read-only API and contract subset

**Date:** 2026-12-21  
**Report:** [Phase 3 API Contract and Negative-Validation Audit](../../qa/reports/PHASE_3_API_CONTRACT_NEGATIVE_TESTS_2026-12-21.md)  
**Overall status:** PARTIAL - 26 passed, 0 failed; protected-endpoint authorization remains open.

| Suite | Result |
|---|---|
| Dashboard | 4 passed |
| G2P Bridge / Example Bank | 6 passed |
| PBMS | 4 passed |
| Registry | 7 passed |
| SPAR read-only subset | 5 passed |
| **Total** | **26 passed** |

The Bridge malformed-request test confirmed three empty-body requests were rejected with HTTP 400/422. SPAR-005 mapping lifecycle was intentionally excluded because it writes mapping state. No valid disbursement/payment request or business-record mutation was performed.

**Open:** protected endpoint 401/403 matrix, role-to-route authorization, token claim/expiry validation, maker-checker, and manual account checks.


## 10. Hub credentialed administrator smoke result

**Date:** 2026-12-21  
**Test ID:** P2-HUB-AUTH-001  
**Result:** Administrator login passed; staff-role verification remains manual.

The approved retry authenticated successfully and displayed the Portal Administrator identity. Four primary home links were observed: Intake Form, Registry, PBMS and Dashboard. The source defines a separate dashboard submenu with three destinations (Register Dashboard, Beneficiary Dashboard and G2P Bridge), not six flat home tiles.

**QA defect:** the current Playwright Hub test expects six flat home tiles and uses a different Registry dashboard label from the source configuration. Update the automation to test authentication, role-filtered home cards and nested dashboard navigation separately. Do not interpret the prior two Hub Playwright failures as a confirmed launcher runtime defect.

**Still open:** staff account role visibility, dashboard submenu rendering/URLs, and PBMS maker-checker role comparison.
