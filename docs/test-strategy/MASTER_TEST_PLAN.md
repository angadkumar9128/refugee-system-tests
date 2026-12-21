# REFUGEE-SYSTEM — Master Test Plan

**Status:** Initial execution baseline; Phase 1 audit is still pending.
**Evidence baseline:** QA run and checklist dated 2026-12-18.
**Companions:** [QA Guidebook](REFUGEE_SYSTEM_QA_GUIDEBOOK.md) · [Coverage Matrix](TEST_COVERAGE_MATRIX.md) · [Defect Register](DEFECT_REGISTER.md)

> This plan describes the testing approach and sequence. It does not claim that every listed test has passed.

## 1. Purpose and scope

Provide a repeatable plan to verify the complete REFUGEE-SYSTEM solution: source/build quality, service health, APIs, contracts, identity and access control, cross-service data exchange, user interfaces, financial simulation, analytics, security, resilience, UAT and release readiness.

| Area | Components / repositories | Main coverage |
|---|---|---|
| Registry | Refugee-Registry: Staff API/UI, Master Data, IAM, AWE, ID Generator, Keycloak | Intake, validation, drafts, submission, approval, registry persistence, search and documents |
| Beneficiary mapping | Refugee-SPAR | Financial-address link/resolve/update/unlink, duplicates, beneficiary portal |
| Cash assistance | REFUGEE_PBMS | Programmes, eligibility, entitlement, enrolment, cycles, approvals, audit |
| Payment orchestration | Refugee-G2P-Bridge | Envelopes, funds checks/blocks, dispatch, callbacks, statements, reconciliation |
| Staff access | Staff-Portal-Hub | SSO, launcher tiles, role visibility and destinations |
| Analytics | Refugee-Dashboard, Superset-Dashboard | Aggregates, filters, KPIs, charts, PII safety and exports |
| Delivery | CI-CD-Monitor and refugee-system-tests | Upstream sync, builds, deployment, test reporting and monitoring |

Out of scope without separate approval: production data, real bank transfers, destructive volume/database resets, unauthorized security testing, or source/business-data changes as part of routine QA.

## 2. Environment assumptions and safety

1. Verify live service state, ports, branches and deployed commits before each run. Historical endpoint lists are snapshots.
2. Application repositories use `develop`; CI-CD-Monitor uses `main`. The QA orchestration repository is `angadkumar9128/refugee-system-tests`.
3. Use synthetic identities, unique run IDs and approved test accounts only.
4. Use Example Bank simulator only; never route tests to a real bank.
5. Confirm test-data ownership before modifying or cleaning records. Do not delete unknown test-like programme or beneficiary records.
6. Never commit credentials, tokens, cookies, private keys, production data or unredacted PII.
7. Do not automatically retry non-idempotent actions such as submit, approve, reject, enrol, disburse or reconcile. For an ambiguous outcome, query the unique business reference first.

## 3. Testing pyramid and flow

| Layer | Goal | Technology | Typical frequency |
|---|---|---|---|
| Static | Catch syntax, type, lint, dependency and config defects | TypeScript, Python checks, dependency audit | Every change |
| Unit | Validate pure business rules, transformations and state machines | pytest and native test frameworks | Every change / CI |
| Component/API | Validate service endpoints, auth, validation and error handling | pytest, Playwright APIRequestContext, OpenAPI | Every PR / deployment |
| Contract | Detect producer/consumer schema drift | OpenAPI, JSON Schema, Schemathesis | Contract changes |
| Integration | Verify service pairs and persistence boundaries | pytest, API clients, read-only DB checks | Each integration release |
| UI | Verify user-visible behavior | Playwright + TypeScript | PR smoke / regression |
| System/E2E | Verify full business journeys | Playwright + API setup and verification | Controlled release gate |
| Manual/exploratory | Find role, usability and workflow issues | Browser, checklists, evidence | Each release |
| Non-functional | Security, load, reliability and privacy | OWASP ZAP, dependency audit, k6 | Scheduled / release |
| UAT | Business acceptance | Signed scenarios and evidence | Before release |

```mermaid
flowchart TD
 A[Change / release candidate] --> B[Phase 0: readiness and safety]
 B --> C[Phase 1: requirements, risk and traceability]
 C --> D[Static checks and unit tests]
 D --> E[Component and API tests]
 E --> F[Contract tests]
 F --> G[Service-pair integration]
 G --> H[Manual and exploratory tests]
 H --> I[UI regression]
 I --> J[System / E2E]
 J --> K[Security, performance and resilience]
 K --> L[UAT and release verification]
 L --> M{Exit criteria met?}
 M -- No --> N[Defect triage and targeted retest]
 N --> D
 M -- Yes --> O[Evidence archive and QA recommendation]
```

## 4. Phased execution

### Phase 0 — Environment and test-data readiness
1. Record timestamp/timezone, repository commits, branches and deployment workflow run.
2. Verify Docker/Compose, expected containers and health/readiness endpoints.
3. Verify SSO and test identities without creating business data.
4. Confirm roles, simulator endpoints, synthetic data namespace and cleanup owner.
5. Capture sanitized baseline logs and service versions.
**Exit:** environment inventory, access plan, data plan and safety checklist are recorded.

### Phase 1 — Master QA coverage audit
1. Inventory repositories, services, APIs, UIs, routes, workers, jobs, databases and identity providers.
2. Extract requirements from approved documentation, OpenAPI, source routes/models/workflows and existing checklists.
3. Assign stable coverage IDs, risk, owner, test level, preconditions and expected evidence.
4. Map every existing test to requirements; identify gaps, duplicates and stale tests.
5. Verify all current statuses against dated reports and artifacts; never copy a historical pass forward.
6. Trace Registry → SPAR → PBMS → Bridge → bank simulator → dashboards data lineage.
7. Map roles and separation-of-duties rules.
8. Record test-data prerequisites, write risks, cleanup and retention rules.
9. Review the matrix and defect register with owners and baseline the approved version.
**Exit:** all critical requirements/journeys have traceable coverage, risk, owner, status and evidence plan.

### Phase 2 — Static analysis and unit tests
1. Run each repository's documented formatter, linter, type checker and dependency checks.
2. Test validators, eligibility/entitlement calculations, state transitions, transformations and reconciliation logic.
3. Cover boundaries, nulls, duplicates, invalid enums, precision, dates and time zones.
4. Mock external systems; unit tests must not need a live bank or identity provider.
5. Record commit, command, test counts, duration and coverage where configured.
**Exit:** mandatory static/unit checks pass or approved exceptions are recorded.

### Phase 3 — Component and API testing
1. Check health/readiness, version and OpenAPI.
2. Test success, malformed/missing fields, invalid enums, duplicates, unauthorized/forbidden, not found, conflict and server errors.
3. Validate response schema, status, correlation IDs and safe error messages.
4. Verify role authorization separately from authentication.
5. Confirm unauthorized calls do not mutate state; use unique IDs/idempotency for writes.
**Exit:** required endpoints and negative cases have evidence.

### Phase 4 — Contract testing
Priority contracts: Registry identity → PBMS; SPAR address resolution → PBMS/Bridge; PBMS payment instruction → Bridge; Bridge request/callback/statement ↔ bank simulator; service aggregates → dashboards; Keycloak claims/roles → applications.
1. Capture provider schema and version.
2. Validate requests/responses and optional/null/enum/date/numeric fields.
3. Compare changes with the last accepted contract.
4. Run consumer compatibility tests before provider deployment.
**Exit:** no unreviewed breaking contract changes.

### Phase 5 — Integration testing
Test pairs first: Registry↔Master Data/IAM/AWE/ID Generator; Registry→PBMS; PBMS↔SPAR; PBMS→Bridge; Bridge↔bank simulator; services→analytics.
1. Prepare uniquely named synthetic data and record baseline state.
2. Execute one controlled operation at a time.
3. Capture request IDs and state transitions.
4. Verify downstream persistence and audit events with read-only checks.
5. Reconcile identifiers, counts, totals and statuses.
6. Test duplicate, timeout, retry and partial-failure behavior.
7. Clean only records created by that same run through an approved cleanup path.
**Exit:** pairwise flows and data invariants reconcile.

### Phase 6 — Manual and exploratory testing
1. Use the approved role and isolated browser profile.
2. Follow documented steps and expected results.
3. Explore adjacent workflows without touching existing records.
4. Check usability, keyboard/focus, responsive behavior, validation and error clarity.
5. Use dedicated synthetic records for save/resume and workflow transitions.
6. Capture masked evidence and record reproducibility/severity.
**Exit:** critical manual scenarios pass or have an explicit blocker, owner and plan.

### Phase 7 — UI automation and regression
Technology: Playwright + TypeScript, shared fixtures, page objects, APIRequestContext, HTML/JUnit reports, traces and screenshots.
1. Run `npx tsc --noEmit` and `npx playwright test --list`.
2. Use a clean context and approved test identity.
3. Prefer accessible locators and condition-based waits.
4. Keep shared-state suites sequential where required.
5. Retry only safe reads; never replay business writes.
6. Attach trace, screenshot and sanitized console/network evidence.
7. Separate auth/session failures from actual product defects.
**Exit:** critical UI scenarios pass in isolated context.

### Phase 8 — System and E2E
1. Create a synthetic Registry record.
2. Validate and approve it using distinct authorized roles.
3. Confirm canonical identity and downstream eligibility.
4. Resolve synthetic financial address in SPAR.
5. Configure a synthetic PBMS programme and enrol beneficiary.
6. Create a controlled disbursement cycle and approve with separate approver.
7. Send instruction to Bridge; verify funds check/block and dispatch in simulator.
8. Process callback/statement and reconcile.
9. Verify dashboard aggregates and privacy controls.
Only run after pairwise integration passes and disposable simulator ledger/cleanup policy is confirmed.
**Exit:** business state, audit trail and financial totals reconcile; no real payment route is possible.

### Phase 9 — Security and privacy
Test authn/authz, role separation, data isolation, CSRF, validation, secrets, dependencies, PII exposure, audit trails and exports. Use passive/baseline ZAP against authorized local targets first. Destructive scans require approval.
**Exit:** no unresolved critical/high security issue without approved exception.

### Phase 10 — Performance, resilience and observability
Use k6 only against approved non-production endpoints. Establish baseline and conservative load first. Test timeouts, bounded retries, worker recovery, queue backlog, duplicate delivery and dependency outages. Record latency percentiles, error rate, resource use and reconciliation lag.
**Exit:** agreed SLOs pass or mitigation/exception is accepted.

### Phase 11 — UAT
Select business scenarios and roles; prepare synthetic data; execute acceptance criteria with stakeholders; record PASS/FAIL/BLOCKED and signed acceptance; track defects rather than silently waiving them.
**Exit:** designated business stakeholders accept critical workflows.

### Phase 12 — Release verification and continuous QA
Verify candidate commits, migrations, deployment logs, health, smoke/API/contract/regression, reconciliation, dashboards, defects and security exceptions. Publish a sanitized report with environment, timestamp, commit and artifacts.
**Exit:** evidence-based GO / CONDITIONAL GO / NO-GO decision is recorded.

## 5. Execution commands

From WSL workspace root:

```bash
cd qa/playwright
npx tsc --noEmit
npx playwright test --list
npm run test:modules
npm run test:registry
npm run test:pbms
npm run test:spar
npm run test:bridge
npm run test:hub
npm run test:dashboard
npm run test:cicd
npm run test:modules:headed
```

Run headed only when a visible browser is useful. Do not run persistent E2E simply because a command exists; first verify its safety gate. Python Registry validation commands are documented in `qa/registry/README.md`.

## 6. Evidence and status rules

Every result records coverage/test ID, environment, commit/workflow run, date/time/timezone, command or steps, expected/actual result, status, sanitized evidence and defect ID if failed.

- **PASS:** current, reviewable evidence proves expected behavior.
- **FAIL:** executed result contradicts expected behavior.
- **BLOCKED:** missing prerequisite prevents safe execution.
- **SKIPPED:** intentionally not run with reason.
- **NOT RUN:** no execution evidence.
- **MANUAL:** test method only; it is not a pass status.

## 7. Entry / exit criteria

**Entry:** approved scope/environment; healthy services; verified test identities; synthetic data and cleanup owner; simulator-only integrations; no environment fault invalidating the run.

**Exit:** critical requirements trace to current tests; P0/P1 pass or authorized exception; no unresolved critical/high security or data-integrity defect; cross-service counts/IDs/totals reconcile; manual blockers accepted by owner; reports contain no secrets or unnecessary PII; release recommendation is recorded.

## 8. Roles

| Role | Responsibility |
|---|---|
| QA lead | Coverage, execution, defect triage, evidence and recommendation |
| Service owner | Domain behavior, fixes, logs and service-level evidence |
| Identity/security owner | Test accounts, claims, RBAC, SSO and exceptions |
| Integration/data owner | Contracts, lineage, reconciliation and cleanup |
| Business approver | UAT and workflow policy acceptance |
| Release owner | Deployment, rollback readiness and go/no-go |

## 9. Current evidence baseline and next step

The 2026-12-18 checklist records 27 passed, 3 failed and 11 manual (41 total). A separate focused module run recorded 27 passed and 0 failed; it had a different scope. Failed checklist rows are REG-010, HUB-001 and HUB-002. PBMS separation-of-duties/admin authentication remain open observations/blockers. A controlled Bridge simulator run processed three synthetic beneficiaries; all three reconciled with zero reversals. Dashboard smoke reported 29 API checks and UI checks passing. Hub production build passed; lint had zero errors and one non-blocking Fast Refresh warning.

Do not merge these different run scopes into one pass rate. The next action is Phase 1: validate the inventory, requirements, test mapping, risks and evidence in [TEST_COVERAGE_MATRIX.md](TEST_COVERAGE_MATRIX.md), then update [DEFECT_REGISTER.md](DEFECT_REGISTER.md). Creating this plan is not completion of the audit.
