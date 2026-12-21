# REFUGEE-SYSTEM — Comprehensive QA & Testing Guidebook

**Audience:** QA engineers, developers, project leads, testers and new contributors**Purpose:** A practical reference for planning, designing, executing, automating and reporting quality assurance across REFUGEE-SYSTEM.**Workspace:** /home/kumar/REFUGEE-SYSTEM (WSL Ubuntu 24.04)**Prepared:** 2026-12-21

> **Important:** This guide describes the recommended QA method and architecture-level business flow. It does not claim that every described test has already been implemented or passed. Verify live endpoints, source revisions, credentials, data contracts and test evidence before execution.

## Contents

1. How to use this guide
2. System overview and repository responsibilities
3. Quality principles
4. Testing hierarchy and pyramid
5. Business workflow
6. Tools and workspace
7. Test data and safety
8. Phase 0 — Readiness and governance
9. Phase 1 — Requirements, risk and coverage
10. Phase 2 — Unit testing
11. Phase 3 — Component and API testing
12. Phase 4 — Contract testing
13. Phase 5 — Integration testing
14. Phase 6 — Manual and exploratory testing
15. Phase 7 — UI automation and regression
16. Phase 8 — System and end-to-end testing
17. Phase 9 — Security testing
18. Phase 10 — Performance and resilience
19. Phase 11 — User acceptance testing
20. Phase 12 — Release verification and continuous QA
21. Data flow and reconciliation
22. Defect management and reporting
23. Recommended QA folder structure
24. Execution commands
25. Entry/exit criteria and release decision
26. Roles and responsibilities
27. Glossary
28. Templates and final diagrams

---

# 1. How to use this guide

Read Sections 2–5 first to understand the system, the business flow and the testing pyramid. Then use the phase chapters as practical instructions. Each phase explains what it tests, why it matters, which technologies to use, how to execute it, what evidence to retain and when it is complete.

Testing is iterative, not a one-way waterfall. A system test may reveal a defect that needs a unit test, API test, contract test and regression test. Manual testing continues after automation is introduced: automation repeats known scenarios; people explore unknown behavior and judge usability.

Use this guide together with:

- README.md — workspace overview and commands.
- docs/setup/LOCAL_SETUP.md — local environment setup.
- docs/AI_HANDOVER/ARCHITECTURE_AND_REPOSITORIES.md — repository map and architecture.
- docs/AI_HANDOVER/LOCAL_ENVIRONMENT_AND_PORTS.md — endpoint snapshot; verify before use.
- docs/AI_HANDOVER/OPERATIONS_AND_SAFETY.md — operational safety.
- docs/test-strategy/QA_STRATEGY.md — concise strategy.
- qa/playwright/README.md — Playwright framework instructions.

# 2. System overview and repository responsibilities

REFUGEE-SYSTEM is a set of independently maintained applications that cooperate to support refugee registration, beneficiary identity resolution, programme-based assistance, payment orchestration and operational reporting.

| Repository / service | Responsibility                                                         | Main QA focus                                                          |
| -------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Refugee-Registry     | Intake, identity, household, legal status and lifecycle source records | Form validation, save/resume, approval, duplicate prevention, audit    |
| Refugee-SPAR         | Mapper and beneficiary services; identity/financial-address mappings   | Mapping lifecycle, uniqueness, resolution and API contracts            |
| REFUGEE_PBMS         | Programmes, eligibility, enrolment, entitlements, cycles and approvals | Business rules, calculations, maker-checker, audit and Bridge hand-off |
| Refugee-G2P-Bridge   | Payment orchestration, partner interface, workers and reconciliation   | Idempotency, retries, callbacks, failure recovery and reconciliation   |
| Refugee-Dashboard    | Registry, PBMS and Bridge operational dashboards                       | Aggregates, filters, permissions, consistency and privacy              |
| Staff-Portal-Hub     | Staff-facing launcher using Keycloak/OIDC SSO                          | Authentication, role-aware tiles and destinations                      |
| CI-CD-Monitor        | GitHub Actions monitoring/reporting                                    | Workflow health and report generation                                  |

The six application repositories use the develop branch; CI-CD-Monitor uses main. Verify this before synchronization. The root QA workspace has its own Git history and branch policy.

## 2.1 Logical architecture

```mermaid
flowchart LR
    Staff[Staff users] --> Hub[Staff Portal Hub]
    Hub --> KC[Keycloak OIDC / SSO]
    Staff --> RegUI[Registry UI]
    Staff --> PBMSUI[PBMS / Odoo UI]
    RegUI --> Registry[Refugee Registry]
    PBMSUI --> PBMS[PBMS]
    Registry --> RegDB[(Registry databases)]
    PBMS --> PBMSDB[(PBMS databases)]
    Registry -. restricted read-only integration .-> PBMS
    PBMS --> Bridge[G2P Bridge]
    Bridge --> SPAR[SPAR Mapper / Beneficiary APIs]
    SPAR --> SPARDB[(SPAR database)]
    Bridge --> Bank[Example Bank simulator]
    Bridge --> BridgeDB[(Bridge / simulator databases)]
    Registry --> Dash[Dashboard APIs and UIs]
    PBMS --> Dash
    Bridge --> Dash
    Dash --> Analytics[(Read-only aggregates)]
    CI[CI-CD Monitor] -. workflow reports .-> Actions[GitHub Actions]
```

This is a logical architecture, not a deployment diagram. Verify routes, event timing, authentication, database permissions and actual call sequence from current source, OpenAPI, Compose and runtime configuration.

## 2.2 Source-of-truth boundaries

- Registry owns refugee registration and lifecycle identity data.
- PBMS consumes Registry information through the configured restricted integration; it must not become a competing master for Registry identity.
- SPAR owns its mapping records and resolution behavior.
- PBMS owns programme, eligibility, enrolment, entitlement and payment-cycle state.
- Bridge owns payment orchestration and partner-facing transaction state.
- Example Bank is the local simulator for safe test payment flows, not a real bank.
- Dashboards are reporting views and should not mutate source-of-truth business records.
- Keycloak authenticates identities and issues tokens; applications must still enforce authorization.

Do not write directly to another service's database to make a test pass. Use supported UI/API workflows or documented read-only inspection.

# 3. Quality principles and objectives

The goal is trustworthy evidence that the system behaves correctly, safely and consistently—not simply a high count of green tests.

1. Risk-based testing: prioritize identity integrity, privacy, authorization, eligibility, entitlement and payment correctness.
2. Test at the cheapest effective layer: test pure rules with unit tests before full-stack tests.
3. Test service boundaries: independent repositories can drift in route, schema, enum and authentication behavior.
4. Use synthetic data only.
5. Keep test environments isolated.
6. Preserve auditability: test IDs, timestamps, expected/actual results and evidence.
7. Never blindly retry state-changing actions.
8. Never weaken Keycloak, CSRF, RBAC, validation or audit controls to make tests pass.
9. Make tests deterministic with unique references, controlled fixtures and bounded waits.
10. Blocked, skipped and manual tests are not passed tests.
11. Automate stable repeatable scenarios; retain human exploratory testing.
12. Add regression coverage for confirmed defects.

Quality dimensions include functional correctness, data integrity, interoperability, authentication, authorization, privacy, reliability, recoverability, performance, usability, accessibility, observability and deployability.

# 4. Testing hierarchy — the testing pyramid

A healthy testing pyramid contains many fast unit tests, fewer component/API and contract tests, fewer cross-service integration tests, and a focused set of complete end-to-end journeys.

```mermaid
flowchart TB
    UAT["Acceptance / UAT\nBusiness users validate operational needs"]
    E2E["System and end-to-end\nComplete business journeys"]
    INT["Integration\nService-to-service exchange and failure behavior"]
    CONTRACT["Contract\nProducer / consumer schema compatibility"]
    API["Component and API\nRoutes, validation, auth and persistence"]
    UNIT["Unit\nFunctions, calculations and isolated rules"]
    UAT --> E2E --> INT --> CONTRACT --> API --> UNIT
```

Security, performance, accessibility, privacy, observability and recovery are cross-cutting dimensions; they do not belong only to one pyramid layer.

| Level              | Main question                                              | Typical owner             | Relative speed |
| ------------------ | ---------------------------------------------------------- | ------------------------- | -------------- |
| Unit               | Is this isolated rule correct?                             | Developer                 | Very fast      |
| Component/API      | Does one service behave correctly through its interface?   | Developer / QA            | Fast           |
| Contract           | Do producer and consumer agree on the interface?           | Both service teams        | Fast           |
| Integration        | Do connected services exchange and process data correctly? | QA / integration engineer | Medium         |
| Manual exploratory | What unexpected behavior can a person discover?            | QA / business tester      | Variable       |
| UI regression      | Do verified user interactions still work?                  | QA automation             | Medium         |
| System/E2E         | Does the complete product work as one system?              | QA / system tester        | Slower         |
| UAT                | Does it meet operational needs?                            | Business users            | Session-based  |

A single requirement should produce layered evidence. For example, eligibility is checked by a unit test, PBMS API test, Registry/PBMS contract test, integration test, UI workflow, system journey and UAT scenario. Higher-level tests do not replace lower-level tests.

# 5. End-to-end business workflow

```mermaid
flowchart TD
    A[Staff signs in through Keycloak] --> B[Open Registry]
    B --> C[Capture synthetic applicant / household]
    C --> D[Validate required and cross-field rules]
    D -->|Invalid| C
    D -->|Valid| E[Save draft / submit intake]
    E --> F[Registry review and decision]
    F -->|Returned / rejected| G[Record reason and permitted correction]
    G --> C
    F -->|Approved| H[Authoritative Registry record]
    H --> I[PBMS reads eligible Registry information]
    I --> J[Programme and eligibility evaluation]
    J -->|Ineligible| K[Record explainable ineligibility]
    J -->|Eligible| L[Authorized enrolment]
    L --> M[Entitlement and cycle preparation]
    M --> N[Independent maker-checker approval]
    N -->|Rejected| M
    N -->|Approved| O[Controlled disbursement instruction]
    O --> P[Bridge validates and resolves via SPAR]
    P -->|Mapping failure| Q[Hold and report]
    P -->|Resolved| R[Example Bank simulator]
    R --> S[Callback / statement / result]
    S --> T[Bridge reconciliation]
    T --> U[Dashboard aggregates]
    K --> U
    Q --> U
```

Important statuses must remain distinct: Draft, Submitted, Under Review, Returned, Rejected, Approved/Registered, Eligible/Ineligible, Enrolled, Cycle Prepared, Approved for Disbursement, Sent, Accepted, Disbursed, Failed, Reversed, Reconciled and Unreconciled. Verify actual state vocabulary in the application.

# 6. Tools, environment and workspace

## 6.1 Recommended technology

| Purpose                              | Technology                                            | Use                                                                |
| ------------------------------------ | ----------------------------------------------------- | ------------------------------------------------------------------ |
| Python unit/API/contract/integration | Pytest                                                | Existing Python QA foundation                                      |
| Browser automation                   | Playwright + TypeScript                               | Existing UI framework                                              |
| HTTP assertions                      | Playwright APIRequestContext or Python requests/httpx | API tests                                                          |
| Schema validation                    | JSON Schema / OpenAPI tooling                         | Contract validation                                                |
| Property-based API tests             | Schemathesis                                          | Add after baseline is stable                                       |
| Performance                          | k6                                                    | Load, stress, spike and soak tests                                 |
| Security                             | OWASP ZAP                                             | Passive baseline first; active scan only in isolated authorized QA |
| Dependencies                         | pip-audit, npm audit and approved scanners            | Dependency risk                                                    |
| CI                                   | GitHub Actions                                        | Repeatable test execution                                          |
| Reports                              | Pytest JUnit, Playwright HTML/JUnit, Markdown         | Machine and human-readable evidence                                |

Do not introduce every tool at once. Start with installed tools and add dependencies after agreeing versions, ownership and environment.

## 6.2 Workspace map

```text
REFUGEE-SYSTEM/
├── repositories/              # Independent application checkouts
├── qa/
│   ├── api/                   # API/component tests
│   ├── contract/              # Producer/consumer contracts
│   ├── integration/           # Cross-service tests
│   ├── security/               # Security tests
│   ├── performance/            # Load/stress/soak tests
│   ├── fixtures/               # Shared setup
│   ├── registry/               # Registry QA
│   ├── playwright/             # UI/API automation
│   ├── test-data/              # Synthetic data and schemas
│   ├── artifacts/              # Screenshots, traces, videos
│   └── reports/                # Test reports
├── docs/
│   ├── architecture/
│   ├── setup/
│   ├── test-strategy/
│   └── AI_HANDOVER/
├── tooling/scripts/
└── .github/workflows/
```

This is a target organization, not an instruction to move files. Inspect existing tests before adding or relocating anything.

## 6.3 Local endpoint reference

The local setup guide records these endpoints as a snapshot. Verify the current runtime and OpenAPI routes before using them.

| Service                      | Local endpoint                              |
| ---------------------------- | ------------------------------------------- |
| Registry UI                  | http://localhost:3150/en                    |
| Registry Staff API           | http://localhost:8271/docs                  |
| Registry Master Data API     | http://localhost:8249/docs                  |
| Registry IAM                 | http://localhost:8220                       |
| Registry AWE health          | http://localhost:8230/v1/awe/health         |
| Registry ID Generator health | http://localhost:8240/v1/idgenerator/health |
| Keycloak refugee realm       | http://localhost:8280/realms/refugee        |
| PBMS Odoo                    | http://localhost:8369/web/login             |
| PBMS Staff API               | http://localhost:8350/docs                  |
| SPAR Mapper API              | http://localhost:8390/docs                  |
| SPAR Beneficiary API         | http://localhost:8391/docs                  |
| Bridge Partner API           | http://localhost:8395/docs                  |
| Example Bank simulator       | http://localhost:8396/docs                  |
| Dashboard API                | http://localhost:8480                       |
| Registry dashboard           | http://localhost:8481                       |
| PBMS dashboard               | http://localhost:8482                       |
| Bridge dashboard             | http://localhost:8483                       |
| Staff Portal Hub             | http://localhost:5173                       |

Superset port 8088 is historical; verify whether it is currently deployed.

# 7. Test data, identities and safety

## 7.1 Synthetic data

- Use fictional names, addresses, identity numbers and financial addresses.
- Give each run a unique prefix, e.g. TEST-QA plus a run identifier.
- Never copy production beneficiary data into test fixtures.
- Redact sensitive data from logs, screenshots and reports.
- Use a documented cleanup contract. If cleanup is not safe, use a disposable environment or retain clearly labelled test evidence.
- Keep passwords and tokens in ignored environment files or approved secret stores.

## 7.2 Role identities

Define test users by role: intake staff, Registry reviewer, programme editor, enrolment approver, disbursement approver, auditor and system administrator. Document allowed and forbidden actions. Verify Keycloak/Odoo group mappings rather than assuming a role from visible menu items.

## 7.3 Separation of duties

Test both positive and negative permissions. Where policy requires maker-checker, verify that the person creating/changing a controlled item cannot approve that same item. An administrator account must not be used to prove a normal staff role works.

## 7.4 High-impact writes

Treat Registry create/submit/approve, programme activation, enrolment, cycle approval, disbursement and reconciliation as high-impact actions. Record the unique synthetic reference and initial state before acting. After an ambiguous response, query the state before retrying.

## 7.5 Payment safety

Use only the local Example Bank simulator. Verify the simulator environment before each payment-related test. Never use production partner credentials or real payment endpoints. Test idempotency and duplicate prevention before retry behavior. Record whether simulator evidence is retained or safely removable.

# 8. Phase 0 — QA governance and readiness

**Goal:** Know what is being tested, where, by whom and under which safety constraints.

### Step-by-step

1. Confirm target release and revision for every repository.
2. Inspect Git status in QA and source checkouts.
3. Confirm local environment files exist without printing secrets.
4. Verify Docker context, containers and health checks.
5. Verify required endpoints and OpenAPI documents.
6. Verify test identities and roles.
7. Identify shared databases and records that must not be changed.
8. Confirm Example Bank is isolated from real payment networks.
9. Confirm evidence and report retention.
10. Publish scope, known blockers and approval requirements.

```mermaid
flowchart TD
    A[Select revision] --> B[Inspect Git changes]
    B --> C[Verify environment and services]
    C --> D[Verify roles and identities]
    D --> E[Verify synthetic data and simulator]
    E --> F{Preconditions safe?}
    F -->|No| G[Record blocker; stop unsafe tests]
    F -->|Yes| H[Approve QA window]
    H --> I[Run smoke baseline]
```

**Evidence:** revision matrix, Git status, service health, role matrix without passwords, readiness checklist and known-risk list.

**Exit:** environment is understood and safe. Missing authentication, unhealthy dependencies or uncertain payment isolation are blockers.

# 9. Phase 1 — Requirements, risk and coverage

**Goal:** Convert requirements and manual scenarios into traceable test cases.

### Step-by-step

1. Collect requirements, stories, business rules, screen flows, API schemas and manual notes.
2. Identify actors, preconditions, actions, state transitions and expected outcomes.
3. Identify source-of-truth ownership for every field.
4. Identify high-impact failure modes: wrong identity, wrong eligibility, wrong amount, unauthorized approval, duplicate payment and incorrect reconciliation.
5. Assign requirement and test-case IDs.
6. Map each requirement to one or more test levels.
7. Mark evidence Passed, Failed, Blocked, Skipped, Manual or Not Run.
8. Choose the lowest reliable layer for each rule.
9. Prioritize by impact and likelihood.
10. Review coverage with developers and business owners.

```mermaid
flowchart LR
    R[Requirement] --> K[Risk assessment]
    K --> T[Test case]
    T --> L[Unit / API / Contract / Integration / UI / UAT]
    L --> X[Execution result]
    X --> E[Evidence]
    E --> D[Defect or verified requirement]
    D --> G[Regression test]
```

Example coverage matrix:

| Requirement                      | Unit | API | Contract  | Integration | UI/E2E  | UAT    |
| -------------------------------- | ---- | --- | --------- | ----------- | ------- | ------ |
| Household counts consistent      | Yes  | Yes | If shared | Optional    | Yes     | Review |
| Only approved records eligible   | Yes  | Yes | Yes       | Yes         | Yes     | Yes    |
| Entitlement is correct           | Yes  | Yes | Yes       | Yes         | Yes     | Yes    |
| Disbursement is idempotent       | Yes  | Yes | Yes       | Yes         | Limited | Yes    |
| Dashboard totals match source    | Yes  | Yes | Yes       | Yes         | Yes     | Yes    |
| Unauthorized user cannot approve | Yes  | Yes | Yes       | Yes         | Yes     | Yes    |

A blank cell is not a pass. It means not planned or not applicable after review.

**Deliverables:** master test plan, coverage matrix, risk register, test inventory and automation candidates.

# 10. Phase 2 — Unit testing

**Goal:** Verify small functions and business rules in isolation.

A unit test should not require a live browser, external API, Keycloak server, bank simulator or real database. Mock external dependencies.

### What to test

**Registry:** required-field rules, household count consistency, date bounds, identity-document validation, derived age, legal-status-dependent requirements.

**PBMS:** eligibility predicates, programme date rules, entitlement calculation/rounding, household versus individual unit, currency precision, cycle totals and state transitions.

**SPAR:** mapping uniqueness, financial-address normalization, resolve/update/unlink rules, duplicate and missing mappings.

**Bridge:** idempotency, payment state transitions, retry policy, callback validation, reconciliation matching and reversal logic.

**Dashboard:** aggregate calculations, filters, suppression and redaction helpers.

**Hub:** role-to-tile visibility, destination URL validation and configuration parsing.

### Step-by-step

1. Identify a pure function or isolated class.
2. Define normal, boundary and invalid inputs.
3. Define expected output or exception.
4. Mock external collaborators.
5. Write Arrange–Act–Assert.
6. Run the focused test.
7. Run the full unit suite.
8. Review branches and edge cases.
9. Fix the implementation or clarify the rule.
10. Keep the test as permanent regression evidence.

Arrange–Act–Assert:

- Arrange: prepare synthetic input and controlled dependencies.
- Act: call the function once.
- Assert: compare actual result to expected result.

Illustrative Python example; confirm entitlement unit and policy before using the expected amount:

```python
def test_flat_entitlement_for_two_eligible_people():
    programme = Programme(amount=100_000, currency="UGX", unit="individual")
    people = [eligible_person(), eligible_person()]

    result = calculate_total_entitlement(programme, people)

    assert result.currency == "UGX"
    assert result.total == 200_000
```

Illustrative boundary test:

```python
@pytest.mark.parametrize(
    "male,female,children,size,valid",
    [(1, 1, 2, 4, True), (1, 1, 2, 5, False)],
)
def test_household_counts(male, female, children, size, valid):
    result = validate_household_counts(male, female, children, size)
    assert result.is_valid is valid
```

**Tools:** Pytest, pytest-cov, mocks/fakes and parameterized tests. Keep source-owned unit tests in their repositories where they naturally belong; do not duplicate them centrally.

**Exit:** critical rules have deterministic positive, negative and boundary tests; no external live service is required.

# 11. Phase 3 — Component and API testing

**Goal:** Verify one service through its interface, including validation, authentication, authorization, persistence and error behavior.

### API test categories

1. Happy path and documented response.
2. Missing required fields.
3. Invalid types, dates, enums and identifiers.
4. Boundary values: zero, negative, precision, maximum and oversized input.
5. Missing, expired, malformed and valid authentication.
6. Valid identity with insufficient permission.
7. Read-after-write persistence verification.
8. Idempotency and duplicate protection.
9. Stable error schema without stack trace or secret leakage.
10. Pagination, sorting, filtering and scope restrictions.

### Service focus

| Service      | Component/API coverage                                         |
| ------------ | -------------------------------------------------------------- |
| Registry     | Intake/submission, register, MDS, IAM, AWE, ID Generator       |
| PBMS         | Programme, eligibility, enrolment, cycle, approval and adapter |
| SPAR         | Mapper and beneficiary APIs; link/resolve/update/unlink        |
| Bridge       | Partner API, instruction lifecycle, callback handling          |
| Example Bank | Simulator funds checks, status and statement endpoints         |
| Dashboard    | Aggregates, filters, safe fields and status codes              |
| Hub          | SSO bootstrap, route guards and destinations                   |

### Step-by-step

1. Read current OpenAPI and route implementation.
2. Identify headers, token scopes and CSRF requirements.
3. Prepare synthetic fixture and unique reference.
4. Call endpoint with supported test client.
5. Assert status, schema and business values.
6. Test allowed and forbidden roles.
7. Verify persisted state through a supported read interface.
8. Check privacy of error responses and logs.
9. Clean up only with an approved contract.
10. Save redacted evidence.

```mermaid
sequenceDiagram
    participant T as QA Test
    participant A as API
    participant I as Identity / Policy
    participant D as Service DB
    T->>A: Request + token + required CSRF
    A->>I: Validate identity and permission
    I-->>A: Allow / deny
    alt Allowed and valid
        A->>D: Read or write owned data
        D-->>A: Result
        A-->>T: Documented success
    else Invalid or unauthorized
        A-->>T: Safe error response
    end
    T->>A: Read-after-write verification
    A-->>T: Persisted state
```

**Exit:** critical routes, validation, authorization, schemas and error behavior are covered.

# 12. Phase 4 — Contract testing

**Goal:** Ensure independently developed services agree on the interfaces and data they exchange.

A contract includes method, route, authentication, headers, request and response fields, types, enums, date/time formats, currency precision, pagination, errors, idempotency and version compatibility.

### Priority contracts

| Producer → consumer         | Contract focus                                                                |
| ---------------------------- | ----------------------------------------------------------------------------- |
| Registry → PBMS             | Approved record visibility, identifiers, legal status and read-only semantics |
| PBMS → Bridge               | Approved instruction, beneficiary, amount, currency and idempotency           |
| Bridge → SPAR               | Identity/financial-address resolution                                         |
| Bridge ↔ Example Bank       | Funds checks, instructions, callbacks and statements                          |
| Source services → Dashboard | Read-only aggregate fields, filters, statuses and safe output                 |
| Hub → Keycloak/apps         | OIDC issuer/client, redirect and destination configuration                    |

### Step-by-step

1. Select a producer/consumer pair.
2. Read producer OpenAPI/schema and consumer expectations.
3. Save a versioned non-secret contract fixture.
4. Validate fields, types, enums, formats and nullability.
5. Test positive and negative examples.
6. Check backward compatibility.
7. Verify auth and error formats.
8. Run when either side changes.
9. Publish contract version and result.
10. Block integration/release for breaking mismatch.

```mermaid
flowchart LR
    P[Producer OpenAPI] --> S[Versioned contract schema]
    C[Consumer expectations] --> S
    S --> V[Contract validation]
    V -->|Compatible| I[Integration may proceed]
    V -->|Mismatch| B[Report and block]
```

Example only:

```python
def test_response_matches_contract(response, schema):
    assert response.status_code == 200
    validate(instance=response.json(), schema=schema)
```

**Exit:** critical boundaries have versioned contracts and agreed field/state semantics.

# 13. Phase 5 — Integration testing

**Goal:** Prove connected services exchange data and cooperate correctly.

This is a high-priority layer for REFUGEE-SYSTEM. Individual services can pass their own tests while integration fails because of route mismatch, wrong identifiers, permissions, stale data, retries or inconsistent state.

### Integration types

- Synchronous API calls
- Restricted read-only database integrations
- Asynchronous queues, workers and callbacks
- Batch imports/exports
- Failure handling: timeout, unavailable service, malformed payload, duplicate event
- Reconciliation across internal and partner records

### Main cross-service journey

```mermaid
flowchart TD
    R[Registry: approved synthetic record] --> P[PBMS: restricted Registry integration]
    P --> E[Eligibility and enrolment]
    E --> C[Entitlement and cycle]
    C --> A[Independent approval]
    A --> G[Bridge: accept instruction]
    G --> S[SPAR: resolve beneficiary]
    S --> B[Example Bank simulator]
    B --> CB[Callback / statement]
    CB --> RC[Bridge reconciliation]
    R --> D[Read-only dashboards]
    E --> D
    RC --> D
    D --> V[Compare counts, amounts and statuses]
```

### Service boundary scenarios

**Registry → PBMS**

- Approved synthetic record becomes visible.
- Draft/rejected records are excluded according to policy.
- Source identifier and legal status are preserved.
- Repeated sync does not create duplicate beneficiaries.
- Changes propagate according to the agreed refresh mechanism.
- PBMS integration account is read-only.

**PBMS → Bridge**

- Only approved instructions are handed off.
- Beneficiary, programme, cycle, amount and currency are correct.
- Correlation/idempotency reference is preserved.
- Duplicate submission does not create a second effect.
- Invalid instructions fail safely.

**Bridge → SPAR**

- Known synthetic beneficiary resolves correctly.
- Missing, disabled, duplicate or malformed mapping is handled safely.
- No silent substitution to another beneficiary occurs.

**Bridge ↔ Example Bank**

- Funds checks and blocks follow contract.
- Accepted/rejected/pending/failed outcomes are handled.
- Callback authentication and correlation IDs are validated.
- Statement data matches the original instruction.
- Duplicate callback does not duplicate the business effect.

**Source services → Dashboard**

- Totals match source data for identical filters/time windows.
- Statuses remain distinct.
- PII is not exposed in aggregate responses.
- Refresh delay is documented.

### Step-by-step integration execution

1. Verify environment and dependency health.
2. Select one scenario and document expected state transitions.
3. Create/select unique synthetic data through supported owner workflow.
4. Record source reference and baseline state.
5. Trigger the next service through supported API/UI path.
6. Verify identifiers and fields received by consumer.
7. Verify consumer state using its read interface.
8. Continue one boundary at a time.
9. Test negative cases and dependency failures separately.
10. Verify idempotency, retry and recovery.
11. Reconcile final records and aggregates.
12. Apply approved cleanup/retention.
13. Save correlated logs, timestamps, IDs and report.

**Exit:** contracts pass, correct data reaches consumers, duplicates/failures are safe, and final records reconcile.

# 14. Phase 6 — Manual and exploratory testing

**Goal:** Use human judgment to validate workflows, discover unexpected behavior and assess usability.

Manual testing remains essential after automation. Automation checks known expectations; exploratory testing discovers expectations the team did not anticipate.

### Manual test types

Functional, UI/usability, exploratory, negative, boundary, accessibility, cross-browser, role-based and operational acceptance testing.

### Step-by-step

1. Read requirement and test case.
2. Select environment and role.
3. Confirm initial record state.
4. Prepare synthetic input.
5. Execute one action at a time.
6. Record expected and actual results.
7. Capture screenshot/recording when useful.
8. Verify persisted state after important writes.
9. Check API/audit evidence if necessary.
10. Record reproducible defect.
11. Retest after fix and record revision.
12. Update coverage matrix.

### Example Registry manual scenario

| Step | Action                              | Expected result                        |
| ---- | ----------------------------------- | -------------------------------------- |
| 1    | Sign in as intake staff             | Correct role and landing page          |
| 2    | Open intake form                    | Expected form loads                    |
| 3    | Enter inconsistent household counts | Clear validation; invalid save blocked |
| 4    | Enter valid synthetic data          | Validation passes                      |
| 5    | Save draft                          | Draft reference shown                  |
| 6    | Navigate away and resume            | Saved data restored                    |
| 7    | Submit once                         | One submission created                 |
| 8    | Review as authorized role           | Reviewer can access submission         |
| 9    | Approve/reject test case            | Correct transition and audit event     |
| 10   | Verify register                     | Final record matches approved data     |

Use a dedicated synthetic record. Never use an existing beneficiary profile as disposable test data.

### Exploratory charters

- Explore household entry with inconsistent counts and unusual dates.
- Explore whether a programme editor can access approval actions.
- Explore delayed or duplicated Bridge callbacks.
- Explore dashboard consistency while a cycle changes state.

Record observations separately from confirmed defects. Confirm the expected behavior and reproduce before marking a defect confirmed.

**Evidence:** case ID, environment/revision, role, synthetic reference, steps, input class, expected/actual, status, screenshot/request ID, timestamp and data impact.

# 15. Phase 7 — UI automation and regression

**Goal:** Automate stable user journeys and prevent previously fixed defects from returning.

The central Playwright framework is the preferred browser automation foundation.

### Framework building blocks

- Fixtures: shared setup, authentication, test data and diagnostics.
- Page objects: reusable interactions and selectors.
- Helpers: waits, safe single-shot submit and assertions.
- Data builders: unique synthetic references.
- Specs: tests grouped by module and scenario.
- Reporters: JUnit, HTML and checklist output.
- Artifacts: screenshots, traces and videos on failure.

### What to automate first

1. Smoke and login/session checks.
2. Critical field validation and read-only UI checks.
3. Stable Registry save/resume with dedicated synthetic data.
4. PBMS role-aware configuration and calculations.
5. SPAR mapping lifecycle.
6. Bridge simulator lifecycle and reconciliation.
7. Dashboard filters and aggregate correctness.
8. Hub navigation and role-aware destinations.
9. Full end-to-end flow after safe test data and cleanup are established.

### Step-by-step

1. Confirm application and test user availability.
2. Load URLs/secrets from ignored environment files.
3. Create unique synthetic reference.
4. Navigate with accessible locators.
5. Assert page state before action.
6. Perform a business write once.
7. Wait for a specific state transition.
8. Verify result via UI and read-only API where appropriate.
9. Attach screenshot/trace on failure.
10. Clean up only through approved cleanup.
11. Run focused module suite.
12. Run broad regression and review flakes.

### Automation safety

- Never automatically retry submit, approve, reject, enrol, payment or reconciliation.
- Bounded retries are for safe idempotent GET/readiness checks only.
- Prefer state-based waits over fixed sleeps.
- Prefer accessible roles/labels over brittle CSS selectors.
- Keep shared-database tests sequential.
- Do not bypass Keycloak to make tests pass.
- Skipped tests are not passed.
- Distinguish setup failures from application defects.

### Existing Playwright commands

```bash
cd /home/kumar/REFUGEE-SYSTEM/qa/playwright
npx tsc --noEmit
npx playwright test --list
npm run test:registry
npm run test:pbms
npm run test:spar
npm run test:bridge
npm run test:hub
npm run test:dashboard
npm run test:modules
npm run report
```

Check qa/playwright/README.md for current script names and environment settings. Confirm that a suite will not mutate shared records before running it.

# 16. Phase 8 — System and end-to-end testing

**Goal:** Verify the complete deployed solution against high-value business scenarios.

System testing is broader than one integration test. It validates the integrated product, including UI, APIs, databases, identity, workers, dashboards and operational behavior.

### Critical journeys

**A — Registration to approved Registry record**

- Intake staff creates synthetic record.
- Required and cross-field validation runs.
- Draft/save/resume works.
- Authorized review/approval occurs.
- Registry record and audit history are correct.

**B — Registry to PBMS eligibility**

- Approved record becomes visible.
- Source reference and legal status are preserved.
- Eligibility runs.
- Ineligible outcome is explainable.
- No duplicate beneficiary is created.

**C — PBMS programme to enrolment**

- Authorized staff configures programme.
- Eligibility is evaluated.
- Beneficiary is enrolled once.
- Amount/currency are correct.
- Maker-checker approval is enforced.

**D — Approved cycle to simulated payment**

- Cycle is prepared and approved.
- Bridge accepts correct instruction.
- SPAR resolves synthetic mapping.
- Simulator processes instruction.
- Callback/statement is matched and reconciled.
- No real payment occurs.

**E — Operational reporting**

- Dashboard filters return expected data.
- KPI totals reconcile to source records.
- Pending/failed/reversed/reconciled remain distinct.
- No unauthorized PII is exposed.

```mermaid
sequenceDiagram
    participant QA as QA Runner
    participant UI as Staff UI
    participant REG as Registry
    participant PBMS as PBMS
    participant SPAR as SPAR
    participant BR as G2P Bridge
    participant BANK as Bank Simulator
    participant DASH as Dashboards
    QA->>UI: Sign in as synthetic role
    UI->>REG: Submit synthetic intake
    REG-->>QA: Verify approved source reference
    REG-->>PBMS: Restricted read-only availability
    QA->>PBMS: Verify eligibility and enrolment
    PBMS->>BR: Approved instruction
    BR->>SPAR: Resolve beneficiary
    SPAR-->>BR: Mapping result
    BR->>BANK: Simulator instruction
    BANK-->>BR: Result / statement
    BR-->>QA: Reconciliation status
    REG-->>DASH: Read-only source data
    PBMS-->>DASH: Read-only programme data
    BR-->>DASH: Read-only payment data
    QA->>DASH: Verify totals and statuses
```

This sequence is illustrative; verify actual implementation call order.

**Exit:** critical journeys pass, no unacceptable critical/high defects remain, role/audit behavior is verified, simulator data reconciles and dashboard totals match source data.

# 17. Phase 9 — Security testing

**Goal:** Protect identities, beneficiary information, programme operations and payment workflows.

Perform only with authorization in a local or dedicated test environment. Avoid destructive scans and production testing without formal approval.

### Security domains

**Authentication/session:** invalid, expired and revoked tokens; logout; expiry/refresh; OIDC issuer/audience/redirect; protected routes.

**Authorization/RBAC:** allowed/forbidden actions; direct API protection; approval separation; record/programme scope; role-specific data.

**CSRF/CORS/browser:** CSRF on state-changing requests; intended CORS origins; secure cookie attributes; validated redirects/callbacks.

**Input/injection:** server-side validation; safe SQL/command/template injection tests; upload type/size; XSS handling; safe error messages.

**Privacy:** minimum necessary fields; redacted logs; synthetic screenshots; export and dashboard permissions.

**Dependencies/configuration:** vulnerable packages; image provenance; exposed ports; debug settings; secrets and TLS.

### Step-by-step

1. Obtain authorization and scope.
2. Confirm synthetic-only data.
3. Inventory UI, API, identity and network surfaces.
4. Build role-permission matrix.
5. Test authentication/session boundaries.
6. Test allowed and forbidden API actions.
7. Test CSRF, CORS and input validation.
8. Run non-destructive dependency/configuration checks.
9. Start with OWASP ZAP passive/baseline scans.
10. Review findings for false positives.
11. Reproduce confirmed findings safely.
12. Report severity, impact, evidence and remediation.
13. Retest and add regression coverage.

Active ZAP scans can submit payloads and create records. Use only a disposable authorized environment, exclude payment actions and destructive routes.

**Exit:** critical role boundaries are verified, critical/high issues are resolved or formally accepted, sensitive data is protected and controls remain enabled.

# 18. Phase 10 — Performance, scalability and resilience

**Goal:** Understand latency, throughput, resource use and recovery under controlled workloads.

Begin after functional contracts and integration journeys are stable. Do not load-test a shared database without a dedicated window and approval.

### Test types

| Type           | Purpose                                 |
| -------------- | --------------------------------------- |
| Baseline       | Normal response behavior                |
| Load           | Expected concurrency                    |
| Stress         | Find system limits                      |
| Spike          | Sudden traffic increase                 |
| Soak/endurance | Long-term degradation                   |
| Recovery       | Return to normal after load             |
| Data volume    | Large synthetic datasets and pagination |

Candidate workloads: Registry search/read, PBMS programme and beneficiary reads, eligibility calculations, SPAR resolution, Bridge validation/queue processing in simulator mode and dashboard aggregates. Do not uncontrolled-load Keycloak login or persistent write/payment routes.

### Step-by-step k6 workflow

1. Agree traffic model and SLOs.
2. Select safe read-only endpoints first.
3. Create isolated environment and synthetic dataset.
4. Record baseline CPU, memory, DB connections and queue depth.
5. Configure gradual ramp-up and bounded duration.
6. Run low-load baseline.
7. Increase to expected load.
8. Run stress/spike/soak separately.
9. Capture p50/p90/p95/p99, throughput and errors.
10. Correlate slow requests with logs, DB and workers.
11. Stop load and verify recovery.
12. Publish results against approved thresholds.

Illustrative k6 template; set READ_ONLY_URL to an approved read-only endpoint. Thresholds below are placeholders, not project SLOs.

```javascript
import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  vus: 5,
  duration: "30s",
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<1000"],
  },
};

export default function () {
  const response = http.get(__ENV.READ_ONLY_URL);
  check(response, {
    "status is successful": (r) => r.status >= 200 && r.status < 300,
  });
  sleep(1);
}
```

Metrics: request rate, p50/p90/p95/p99, errors/timeouts, CPU/memory, DB duration/connections, queue depth, worker time, cache ratio, restarts and recovery time.

**Exit:** agreed SLOs are met, no unexplained resource leaks/error spikes occur, recovery succeeds and no shared business data was unintentionally mutated.

# 19. Phase 11 — User acceptance testing (UAT)

**Goal:** Representative operational users confirm that the product supports their real work and policy requirements.

UAT is a business acceptance activity, not simply another automated QA run.

### Preparation

- Select representative roles and workflows.
- Agree business acceptance criteria.
- Prepare synthetic scenarios and expected outcomes.
- Prepare stable UAT environment.
- Brief participants on scope and safety.
- Define feedback and defect recording.

### Example scenarios

- Intake staff registers and saves a valid application.
- Reviewer makes a permitted decision and sees audit history.
- Programme staff configures an approved programme.
- Eligibility and entitlement match policy.
- Independent approver authorizes a permitted cycle.
- Operator verifies simulator processing and reconciliation.
- Auditor sees appropriate reports without unauthorized PII.
- Staff navigates applications through Hub.

### Execution

1. Business user receives scenario and role.
2. User performs workflow without developer intervention.
3. User records success, issue or usability concern.
4. QA validates evidence and classifies defects.
5. Product/business owner decides whether criterion is met.
6. Unmet criteria are fixed or formally accepted with risk.
7. Business owner signs UAT record.

**Exit:** critical acceptance scenarios are complete, business owner approves, and open issues have owners and explicit risk decisions.

# 20. Phase 12 — Release verification and continuous QA

**Goal:** Ensure changes receive proportionate repeatable checks and deployed builds match tested revisions.

```mermaid
flowchart TD
    A[Commit / pull request] --> B[Lint and static checks]
    B --> C[Unit tests]
    C --> D[API / component tests]
    D --> E[Contract tests]
    E --> F[Build artifacts]
    F --> G[Deploy isolated QA]
    G --> H[Smoke checks]
    H --> I[Integration tests]
    I --> J[Playwright regression]
    J --> K[Security baseline]
    K --> L{Release gates met?}
    L -->|No| M[Block and publish evidence]
    L -->|Yes| N[Approval and release]
    N --> O[Post-deploy smoke and monitoring]
```

A local self-hosted runner that updates WSL is a deployment convenience, not a substitute for isolated CI. Do not make risky persistent integration tests mandatory on a shared workstation.

### Suggested cadence

| Trigger           | Checks                                                      |
| ----------------- | ----------------------------------------------------------- |
| Every code change | Lint, type checks, unit, targeted API/contract              |
| Pull request      | Relevant component, contracts, build, focused security      |
| Nightly           | Smoke, integration, broad UI regression in isolated QA      |
| Weekly            | Broader security/dependency review and performance baseline |
| Before release    | Full regression, system E2E, security, performance and UAT  |
| After deployment  | Smoke, health, logs and critical workflow probes            |

### Deployment verification

1. Record source commit for every repository.
2. Confirm intended branch and local changes.
3. Build/deploy selected services.
4. Verify health and API readiness.
5. Run smoke tests.
6. Run tests related to changed boundaries.
7. Verify downstream consumers after contract/data changes.
8. Capture image tags/digests, logs and reports.
9. Confirm volumes and local secrets were preserved.
10. Publish deployment and QA status.

A release must not be called green solely because containers are running.

# 21. Cross-service data flow and reconciliation

## 21.1 Conceptual data flow

```mermaid
flowchart LR
    subgraph REG["Registry domain"]
      RUI[Staff intake UI]
      RAPI[Registry APIs]
      RDB[(Registry DB)]
      RUI --> RAPI --> RDB
    end
    subgraph PB["PBMS domain"]
      PAPI[PBMS APIs / Odoo]
      PDB[(PBMS DB)]
      PAPI --> PDB
    end
    subgraph SP["SPAR domain"]
      SAPI[Mapper / Beneficiary APIs]
      SDB[(SPAR DB)]
      SAPI --> SDB
    end
    subgraph GB["Bridge domain"]
      BAPI[Bridge API / workers]
      BDB[(Bridge DB)]
      BAPI --> BDB
    end
    subgraph BANK["Simulator domain"]
      EAPI[Example Bank API]
      EDB[(Simulator DB)]
      EAPI --> EDB
    end
    RDB -. restricted read-only integration .-> PAPI
    PAPI -->|approved instruction| BAPI
    BAPI -->|resolve reference| SAPI
    BAPI -->|simulated instruction| EAPI
    EAPI -->|result / statement| BAPI
    REG --> DASH[Read-only dashboards]
    PB --> DASH
    GB --> DASH
```

## 21.2 Data lineage questions

At every boundary ask:

1. Who owns this field?
2. What is the stable correlation key?
3. Can the consumer read or change it?
4. What is the authoritative status?
5. How quickly should updates appear?
6. What if a message is duplicated?
7. What if the consumer is unavailable?
8. How is the final state reconciled?
9. What may the current role see?
10. How can QA prove lineage without exposing PII?

## 21.3 Reconciliation matrix

| Business object          | Source of truth      | Consumer/view                      | Reconciliation                                  |
| ------------------------ | -------------------- | ---------------------------------- | ----------------------------------------------- |
| Refugee identity/status  | Registry             | PBMS, dashboards                   | Source reference and approved status match      |
| Beneficiary mapping      | SPAR                 | Bridge                             | Expected synthetic mapping resolves             |
| Programme/benefit        | PBMS                 | Consumers/dashboards as applicable | Code, status, dates and currency match contract |
| Enrolment                | PBMS                 | Cycle/payment                      | One valid enrolment per policy                  |
| Entitlement              | PBMS                 | Payment instruction                | Amount, unit and currency correct               |
| Disbursement instruction | PBMS/Bridge boundary | Bridge/simulator                   | One instruction per idempotency reference       |
| Partner outcome          | Simulator            | Bridge                             | Callback/statement matches instruction          |
| Reconciliation state     | Bridge               | Dashboard                          | Counts and amounts match reconciled records     |
| KPI                      | Dashboard            | Staff users                        | Aggregate equals source for same filters/window |

## 21.4 Reconciliation equations

Confirm business definitions, reversals and partial payments before using these formulas.

- Eligible count = unique beneficiaries satisfying approved eligibility.
- Enrolled count = unique valid enrolments for the programme/cycle.
- Expected cycle total = sum of approved entitlements in the cycle.
- Simulator accepted total = sum of accepted instructions for that cycle.
- Reconciled total = sum of instructions matched to expected partner result.
- Unreconciled count = submitted instructions without a valid matched final result.

Accepted, paid, settled and reconciled are not necessarily equivalent.

## 21.5 Evidence

Preserve unique synthetic correlation ID, source/consumer state, request/event ID, timestamp/timezone, synthetic amount/currency, expected/actual status, reconciliation result and redacted evidence.

# 22. Defect management and reporting

## 22.1 Defect lifecycle

```mermaid
stateDiagram-v2
    [*] --> New
    New --> Triaged
    Triaged --> Assigned
    Assigned --> InProgress
    InProgress --> Fixed
    Fixed --> Retest
    Retest --> Verified
    Retest --> Reopened
    Reopened --> Assigned
    Verified --> Closed
    Triaged --> Deferred
    Deferred --> Assigned
    New --> Rejected
    Closed --> [*]
```

## 22.2 Severity

| Severity         | Meaning                                                                                                  | Example                                         |
| ---------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Critical / Sev 1 | Data loss, unauthorized sensitive access, wrong real-world financial effect or critical workflow failure | Unauthorized disbursement                       |
| High / Sev 2     | Major business function unusable or material calculation error                                           | Incorrect entitlement or approval bypass        |
| Medium / Sev 3   | Important function impaired with workaround                                                              | Incorrect filter or recoverable workflow defect |
| Low / Sev 4      | Cosmetic or minor usability issue                                                                        | Misaligned label                                |

Severity is impact; priority is when to fix. Agree taxonomy with stakeholders.

## 22.3 Defect template

```markdown
## BUG-ID — Short title
- Module / service:
- Environment and revision:
- Severity / priority:
- Status:
- Requirement / test case:
- Role:
- Synthetic reference:
- Preconditions:

### Steps to reproduce
1.
2.
3.

### Expected result
### Actual result
### Evidence: screenshot / trace / request ID / redacted log
### Timestamp and timezone
### Data impact and cleanup/retention
### Suggested owner / remediation
### Retest evidence
```

## 22.4 Test statuses

- PASSED — assertions and preconditions satisfied with evidence.
- FAILED — reproducible assertion failed.
- BLOCKED — dependency/precondition prevented execution.
- SKIPPED — intentionally not executed; reason required.
- MANUAL — requires human execution/judgment; not automated.
- NOT RUN — no attempt made.
- NEEDS REPRODUCTION — observation not confirmed.
- FIXED / RETEST PENDING — change exists but verification incomplete.
- VERIFIED — fix passed defined regression/retest.

Never count Blocked, Skipped, Manual or Not Run as Passed.

## 22.5 QA report contents

Executive summary; revisions/environment; scope/exclusions; counts by status and layer; critical journey results; defects by severity; security/performance findings; reconciliation; blockers/risks; evidence links; release recommendation and approvals.

# 23. Recommended QA folder structure

The current workspace already contains some of these directories. This is a target structure, not an instruction to move existing files.

```text
qa/
├── MASTER_TEST_PLAN.md
├── TEST_COVERAGE_MATRIX.md
├── DEFECT_REGISTER.md
├── TEST_EXECUTION_LOG.md
├── api/
│   ├── tests/
│   └── schemas/
├── contract/
│   ├── schemas/
│   ├── registry_pbms/
│   ├── pbms_bridge/
│   ├── bridge_spar/
│   └── bridge_bank/
├── integration/
│   ├── registry_pbms/
│   ├── pbms_bridge/
│   ├── bridge_spar/
│   ├── bridge_bank/
│   └── dashboard_reconciliation/
├── security/
│   ├── auth/
│   ├── rbac/
│   ├── csrf_cors/
│   ├── input_validation/
│   └── dependency_scans/
├── performance/
│   ├── k6/
│   ├── scenarios/
│   └── baselines/
├── manual/
│   ├── test-cases/
│   ├── exploratory-charters/
│   └── uat/
├── fixtures/
├── test-data/
├── playwright/
└── reports/
```

Keep service-coupled unit tests in the owning repositories where appropriate. Use the central QA workspace for cross-repository tests, shared fixtures, system journeys and release evidence. Avoid duplicate copies of the same test.

# 24. Execution commands and operating procedure

## 24.1 Readiness

```bash
cd /home/kumar/REFUGEE-SYSTEM
make audit

cd qa/playwright
npx tsc --noEmit
npx playwright test --list
```

Do not synchronize or overwrite local changes merely to make the audit clean. Review diffs and preservation first.

## 24.2 Python QA

```bash
cd /home/kumar/REFUGEE-SYSTEM
source .venv/bin/activate
pip install -r qa/api/requirements.txt
make test-python
```

Install dependencies only when the dependency review says it is necessary.

## 24.3 Playwright

```bash
cd /home/kumar/REFUGEE-SYSTEM/qa/playwright
npx tsc --noEmit
npx playwright test --list
npm run test:registry
npm run test:pbms
npm run test:spar
npm run test:bridge
npm run test:hub
npm run test:dashboard
npm run test:modules
npm run report
```

Check the current Playwright README for authoritative scripts and environment settings. Confirm that write-enabled suites will not mutate shared records.

## 24.4 Reports

Existing framework outputs include:

- HTML: qa/reports/playwright-html/
- JUnit: qa/reports/
- Module checklist Markdown/JSON: qa/reports/playwright/
- Screenshots, traces and videos: qa/artifacts/playwright/

Store the report with application revisions and environment snapshot.

## 24.5 Daily QA loop

```mermaid
flowchart TD
    A[Check revisions and Git status] --> B[Check environment health]
    B --> C[Run smoke tests]
    C --> D[Run changed-service unit/API tests]
    D --> E[Run affected contracts]
    E --> F[Run affected integrations]
    F --> G[Run relevant Playwright regression]
    G --> H[Review failures and artifacts]
    H --> I[Update defects and coverage]
    I --> J[Publish QA summary]
```

# 25. Entry/exit criteria and release decision

| Phase         | Entry                                         | Exit                                            |
| ------------- | --------------------------------------------- | ----------------------------------------------- |
| Readiness     | Scope and revision selected                   | Environment and safety verified                 |
| Coverage      | Requirements/manual notes available           | Traceability and risk reviewed                  |
| Unit          | Rules understood                              | Critical rules tested deterministically         |
| API/component | Service and test identity available           | Routes, validation and RBAC tested              |
| Contract      | Producer/consumer identified                  | Compatibility verified                          |
| Integration   | Contracts pass and safe fixtures exist        | Data exchange/failures/reconciliation verified  |
| Manual        | Stable environment and cases available        | Evidence and defects recorded                   |
| UI automation | Stable workflow and selectors                 | Reliable regression with evidence               |
| System/E2E    | Dependencies and test data ready              | Critical journeys pass                          |
| Security      | Authorized scope                              | Findings triaged and critical controls verified |
| Performance   | SLO, isolated environment and workload agreed | Results meet agreed targets                     |
| UAT           | Acceptance criteria and users available       | Business sign-off or exceptions recorded        |
| Release       | Mandatory gates reported                      | Approved deployment and post-deploy checks      |

Release decisions:

- **GO:** mandatory criteria met and no unacceptable open risk.
- **CONDITIONAL GO:** non-critical issues accepted by authorized owner with mitigation and due date.
- **NO-GO:** critical safety, security, privacy, data-integrity or financial issue remains.
- **NOT ASSESSED:** evidence missing; never represent as a pass.

Final checklist:

- [ ] Revisions recorded
- [ ] Git changes preserved/reviewed
- [ ] Environment readiness recorded
- [ ] Unit and API suites passed
- [ ] Critical contracts passed
- [ ] Critical integrations passed
- [ ] Manual exploratory checks completed
- [ ] UI regression passed
- [ ] System E2E passed
- [ ] Security assessment reviewed
- [ ] Performance reviewed where required
- [ ] Data reconciliation verified
- [ ] Critical/high defects resolved or formally accepted
- [ ] UAT sign-off recorded where required
- [ ] Post-deploy smoke passed
- [ ] Reports/evidence archived

# 26. Roles and responsibilities

| Role                         | Responsibility                                                   |
| ---------------------------- | ---------------------------------------------------------------- |
| Developer                    | Unit/component tests, code quality and fixes                     |
| QA engineer                  | Planning, manual, automation, integration, defects and retesting |
| Integration engineer         | Contracts, service boundaries, data mapping and recovery         |
| Security engineer            | Threat/risk review and security findings                         |
| Performance engineer         | Workload, load execution and bottleneck analysis                 |
| Product/business owner       | Requirements, policy, risk acceptance and release decision       |
| UAT participant              | Validate operational workflow and usability                      |
| Operations/platform engineer | Environment, deployment, observability and recovery              |

Small teams may combine roles, but responsibilities and approvals should remain explicit. A person should not approve their own high-risk change where separation of duties is required.

# 27. Glossary

- QA: Quality Assurance; processes that prevent and detect quality problems.
- Test case: Preconditions, steps, inputs and expected result.
- Test suite: Group of related test cases.
- Regression: Re-running tests to ensure changes did not break existing behavior.
- Smoke: Fast checks that a build/environment is basically usable.
- Unit: Isolated function/class test.
- Component: One service and its immediate dependencies.
- API: Application interface test.
- Contract: Producer/consumer schema and behavior compatibility.
- Integration: Multiple components exchange/process data correctly.
- System: Complete integrated product test.
- E2E: Full user/business journey.
- Manual: Human execution and evaluation.
- Exploratory: Learning, designing and executing tests together.
- UAT: User Acceptance Testing by business users.
- RBAC: Role-Based Access Control.
- OIDC: OpenID Connect.
- CSRF: Cross-Site Request Forgery.
- Idempotency: Repeating a logical request does not create another business effect.
- Reconciliation: Matching records across systems and resolving differences.
- SLO: Service Level Objective.
- p95 latency: Time within which 95% of measured requests complete.
- Soak test: Sustained workload to detect long-term degradation.
- Traceability: Link between requirements, tests, results and defects.
- Flaky test: Test with unpredictable outcomes unrelated to product change.

# 28. Templates and final diagrams

## Appendix A — Test case template

```markdown
# TEST-ID — Test title
- Requirement:
- Module:
- Test level:
- Priority / risk:
- Type: Positive / Negative / Boundary / Security / Performance
- Environment and revision:
- Role:
- Synthetic reference:
- Preconditions:

## Steps
| # | Action | Input | Expected result |
|---|---|---|---|
| 1 | | | |
| 2 | | | |

## Execution
- Actual result:
- Status:
- Timestamp:
- Evidence:
- Defect ID:
- Data created/changed:
- Cleanup/retention:

## Review
- Executed by:
- Reviewed by:
- Retest revision:
```

## Appendix B — Requirement-to-test example

Requirement: A beneficiary must not be paid twice for the same approved instruction.

| Layer       | Test                                                              |
| ----------- | ----------------------------------------------------------------- |
| Unit        | Idempotency key maps repeated logical requests to same operation  |
| API         | Repeated request returns documented duplicate/idempotent response |
| Contract    | PBMS/Bridge agree on key and response semantics                   |
| Integration | Duplicate hand-off does not create second simulator instruction   |
| System      | Retry remains one logical disbursement and one reconciliation     |
| Manual      | Operator can identify duplicate/already processed instruction     |
| Security    | Unauthorized caller cannot replay/alter another instruction       |
| UAT         | Operator understands duplicate warning and status                 |

## Appendix C — Risk model

```text
Risk score = Likelihood × Impact

1–4    Low
5–9    Medium
10–16  High
17–25  Critical
```

This is a starter model; project owners must approve scoring and override rules. Identity integrity, privacy and financial correctness may be treated as critical regardless of score.

## Appendix D — Project testing flow

```mermaid
flowchart TD
    A[Requirements and architecture] --> B[Risk and coverage plan]
    B --> C[Unit tests]
    C --> D[API / component tests]
    D --> E[Contract tests]
    E --> F[Integration tests]
    F --> G[Manual exploratory testing]
    G --> H[Playwright UI regression]
    H --> I[System / E2E]
    I --> J[Security and performance]
    J --> K[UAT]
    K --> L{Acceptance gates met?}
    L -->|No| M[Defect triage and remediation]
    M --> C
    L -->|Yes| N[Release approval]
    N --> O[Deployment verification]
    O --> P[Continuous regression]
    P --> B
```

Manual, security and performance activities may run in parallel during a sprint; this diagram shows the evidence path toward release.

## Appendix E — Complete project data-flow diagram

```mermaid
flowchart TB
    subgraph USERS["Users and identity"]
      STAFF[Staff roles]
      KC[Keycloak OIDC / SSO]
      HUB[Staff Portal Hub]
      STAFF --> KC --> HUB
    end
    subgraph REG["Registry domain"]
      RUI[Registry UI]
      RAPI[Registry APIs / workflow]
      RDB[(Registry source DB)]
      RUI --> RAPI --> RDB
    end
    subgraph PBMS["PBMS domain"]
      PUI[Odoo / PBMS UI]
      PAPI[PBMS APIs and rules]
      PDB[(PBMS databases)]
      PUI --> PAPI --> PDB
    end
    subgraph SPAR["SPAR domain"]
      SAPI[Mapper / Beneficiary APIs]
      SDB[(SPAR database)]
      SAPI --> SDB
    end
    subgraph PAYMENT["Payment domain — simulator only"]
      BAPI[Bridge API / workers]
      BDB[(Bridge database)]
      EAPI[Example Bank simulator]
      EDB[(Simulator database)]
      BAPI --> BDB
      EAPI --> EDB
    end
    subgraph REPORTS["Reporting"]
      DAPI[Dashboard APIs]
      DUI[Registry / PBMS / Bridge dashboards]
      ADB[(Read-only aggregates)]
      DAPI --> ADB --> DUI
    end
    HUB --> RUI
    HUB --> PUI
    RDB -. restricted read-only integration .-> PAPI
    PAPI -->|approved instruction| BAPI
    BAPI -->|resolve beneficiary| SAPI
    SAPI -->|mapping result| BAPI
    BAPI -->|simulated instruction| EAPI
    EAPI -->|result / statement| BAPI
    RDB -. read-only reporting .-> DAPI
    PDB -. read-only reporting .-> DAPI
    BDB -. read-only reporting .-> DAPI
```

## Appendix F — When a test fails

1. Do not immediately rerun a state-changing test.
2. Capture failing test, timestamp, revision and correlation ID.
3. Identify setup, identity, network, service, contract, data or assertion failure.
4. Check whether a business write may have succeeded despite timeout.
5. Read state through the owning service's supported interface.
6. Compare request/response with contract.
7. Reproduce at the lowest reliable layer.
8. Record defect or test-infrastructure issue.
9. Add regression test after root cause is fixed.
10. Rerun focused test, affected integration and system suites.

## Appendix G — Project safety reminders

- Do not create additional Registry beneficiaries without explicit approval and a dedicated synthetic scenario.
- Preserve existing Git modifications and untracked files.
- Verify branch policy before synchronization.
- Never use destructive Docker volume resets or database cleanup.
- Do not blindly rerun seed scripts on populated databases.
- Never use real payment networks or production partner credentials.
- Do not bypass Keycloak, CSRF or RBAC.
- Never commit credentials, tokens, cookies or real personal data.
- Treat dates, ports, container state and endpoints in old reports as snapshots.

---

## Document maintenance

Update this guide when repositories, service contracts, business workflows, tools, environments, phase gates or release policy change. Keep run-specific outcomes in the coverage matrix, defect register and dated execution reports; do not turn this guide into a test-run log.

**End of guidebook.**
