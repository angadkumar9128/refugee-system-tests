# QA strategy and growth path

## Test layers

1. Smoke: process availability and critical page/API response checks.
2. API: request/response, validation, authentication and authorization.
3. Contract: schema compatibility between PBMS, Registry, Bridge and SPAR.
4. Integration: controlled multi-service workflows using synthetic data.
5. UI/E2E: Playwright journeys for staff-facing and beneficiary-facing flows.
6. Security: RBAC, session handling, input validation, secrets and dependency checks.
7. Performance: opt-in load tests after stable endpoints and safe test data are established.

## Playwright conventions

- Keep browser tests in `qa/playwright/tests/{smoke,api,e2e}`.
- Use fixtures for authentication and seeded synthetic records; never embed credentials in test files.
- Keep base URLs and credentials in ignored environment files.
- Capture traces, screenshots and videos on failure; retain JUnit and HTML reports.
- Add browser projects (Firefox/WebKit/mobile) only when required and after Chromium baseline is stable.

## Test data

All local test beneficiaries must be fictional. Use deterministic IDs with a `TEST-` prefix and explicit cleanup procedures. Do not use production payment endpoints.

## CI readiness

The Playwright runner supports `CI=true`, bounded workers, retries and JUnit output. CI pipelines can later invoke `npm ci && npx playwright install --with-deps chromium && npx playwright test` and archive `qa/reports` plus `qa/artifacts`.

## Exit criteria

A test is considered validated only when its target service and route are confirmed, preconditions are controlled, assertions are meaningful, and a reproducible report is generated. Skipped checks are not counted as passing coverage.
