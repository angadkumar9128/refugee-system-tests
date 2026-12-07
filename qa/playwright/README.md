# Playwright QA runner

This package is isolated from the application repositories and uses TypeScript with `@playwright/test`.

## Commands

```bash
npm install
npx playwright install chromium
npx tsc --noEmit
npx playwright test --list
npx playwright test
npx playwright show-report ../../qa/reports/playwright-html
```

## Configuration

Workspace-level `.env` is loaded by `playwright.config.ts`. `APP_BASE_URL` enables the application smoke check. `API_BASE_URL` and `API_HEALTH_PATH` enable the API availability check only after the actual route is verified. Missing endpoint configuration causes a visible skip, not a false pass.

## Reports and artifacts

- HTML report: `qa/reports/playwright-html/`
- JUnit XML: `qa/reports/playwright-junit.xml`
- Traces, screenshots and videos: `qa/artifacts/playwright/`

Artifacts are excluded from Git by the workspace `.gitignore`.

## Growth

Add reusable authentication, API, database and synthetic-data fixtures under `tests/` or `qa/fixtures/`. Keep business-flow E2E tests in `tests/e2e/`. Expand to Firefox/WebKit/mobile projects after the Chromium baseline is stable.
