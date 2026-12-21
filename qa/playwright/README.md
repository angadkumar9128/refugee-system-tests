# Refugee System Playwright QA

Central, checklist-driven Playwright framework for the Refugee System workspace. It tests the live UI and API contracts across Registry, PBMS, SPAR, G2P Bridge, Staff Portal Hub, and the Registry/PBMS/Bridge dashboards. CI/CD Monitor is included as a report-viewer check where a published viewer is configured.

## Framework layout

- `fixtures/base-test.ts`: shared diagnostics, page/popup instrumentation, console/runtime/network error capture, safe native-dialog handling, and failure attachments.
- `helpers/waits.ts`: condition-based waits, URL waits, safe GET retries with bounded backoff, and popup helpers.
- `helpers/submit-safely.ts`: single-shot helper for submit/approve/reject actions; never blindly retries business writes.
- `pages/`: page objects for business journeys, starting with Registry submissions/intake.
- `data/synthetic-refugees.ts`: five unique, explicitly synthetic Registry scenarios with per-run external references.
- `tests/modules/`: independently runnable module suites.
- `checklists/module-checklists.ts` and `reporters/module-checklist-reporter.ts`: machine-readable and Markdown module coverage reports.
- `tests/system/`: cross-repository integration and stack smoke tests.
- `tests/api/` and `tests/smoke/`: focused API and environment checks.

## Run commands

Run from WSL:

- `npm test` — local default; headed unless PW_MODE overrides it.
- `npm run test:headed` — visible Chromium with 125 ms default action slow-motion.
- `PW_SLOW_MO_MS=300 npm run test:headed` — slower live demonstration.
- `npm run test:headless` — headless local run.
- `npm run test:ci` — CI-style headless run.
- `npm run test:registry`, `test:pbms`, `test:spar`, `test:bridge`, `test:hub`, `test:dashboard`, `test:cicd` — module-specific runs.
- `npm run test:modules:headed` — all module suites in a visible browser.
- `npm run report` — open the HTML report.

The runner is intentionally sequential (one worker) because the modules share local databases and identity services. It does not use `networkidle` as a generic readiness condition because Celery, polling, and long-lived connections can keep a page busy.

## Resilience and safety rules

1. Prefer Playwright auto-waiting and explicit locator assertions; use `expect.poll` for asynchronous state transitions.
2. Use bounded exponential backoff only for idempotent GET/readiness checks.
3. Do not retry POST, form submission, approval, rejection, enrolment, payment, or reconciliation automatically. If the response is ambiguous, query the business identifier and current state before deciding what to do.
4. Unexpected browser alerts are accepted; confirmation/prompt dialogs are dismissed by the shared fixture. Tests that intentionally exercise a dialog must register a specific handler in that test.
5. New tabs/popups, page errors, console errors, failed requests, and HTTP 5xx responses are captured. Failed tests attach diagnostics and a full-page screenshot; Playwright also retains traces and videos.
6. Tests use unique synthetic references and record IDs. Do not use real beneficiary identity or financial details.
7. Never reset volumes, delete existing beneficiary rows, or use application admin APIs to bypass the UI/RBAC flow.
8. Persistent Registry/PBMS/Bridge business flows remain gated until a dedicated test environment or explicit test-data cleanup contract is verified.

## Module coverage map

- **Registry:** Staff API, Master Data, IAM, AWE, ID Generator, Keycloak, Staff UI, submissions, blank intake, field/section validation, save/resume, submission lifecycle, AWE decisions, and final RF record verification.
- **PBMS:** Staff API/OpenAPI, Odoo/Keycloak login, program configuration, eligibility/entitlement rules, registry beneficiary adapter, enrolment cycles, approval queues, disbursement cycles, RBAC/separation of duties, audit history, and Bridge hand-off.
- **SPAR:** Mapper and Beneficiary APIs, OpenAPI contracts, financial-address link/resolve/update/unlink lifecycle, duplicate rejection, and beneficiary portal journeys.
- **G2P Bridge:** Partner API and Example Bank contracts, funds checks/blocks, envelope creation/amend/cancel, disbursement, worker state transitions, bank callback/statement, and MT940 reconciliation.
- **Staff Portal Hub:** SSO shell, role-aware application tiles, configured URLs, navigation and popup/redirect behaviour.
- **Dashboards:** Registry/PBMS/Bridge health, filters, KPI/chart API contracts, rendered UI, safe aggregate output, suppression behaviour, and exports.
- **CI/CD Monitor:** report-generation logic remains covered by its Python unit suite; Playwright report-viewer check is enabled only when CI_MONITOR_REPORT_URL is configured.

## Evidence and reporting

- HTML report: `qa/reports/playwright-html/`
- JUnit XML: `qa/reports/playwright-junit.xml`
- Module checklist Markdown/JSON: `qa/reports/playwright/module-checklist-results.*`
- Screenshots, video and traces: `qa/artifacts/playwright/`

Statuses are PASSED, FAILED, SKIPPED, MANUAL, or PENDING. MANUAL and SKIPPED are not counted as passed.

## Environment

Workspace `.env` is loaded first, then `qa/playwright/.env`. Keep credentials in local ignored env files; never commit passwords or session cookies. Relevant overrides include `REGISTRY_UI_URL`, `REGISTRY_STAFF_USERNAME`, `REFUGEE_DEMO_USER_PASSWORD`, `PBMS_ODOO_URL`, `PBMS_STAFF_API_URL`, `SPAR_MAPPER_URL`, `SPAR_BENEFICIARY_URL`, `BRIDGE_API_URL`, `EXAMPLE_BANK_API_URL`, `STAFF_PORTAL_URL`, `DASHBOARD_API_URL`, `REGISTRY_DASHBOARD_URL`, `PBMS_DASHBOARD_URL`, `BRIDGE_DASHBOARD_URL`, and optional `CI_MONITOR_REPORT_URL`.

## Validate the framework before live tests

```bash
npx tsc --noEmit
npx playwright test --list
npm run test:modules
```
