import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '.env'), override: false });

const isCI = Boolean(process.env.CI);
const mode = process.env.PW_MODE ?? (isCI ? 'headless' : 'headed');
const headless = mode !== 'headed';
const slowMo = headless ? 0 : Number(process.env.PW_SLOW_MO_MS ?? 125);

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: isCI,
  // Avoid automatic replay of non-idempotent workflows (submission, approval, payment).
  // Transient retries are implemented only for safe GET/readiness probes.
  retries: 0,
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  reporter: [
    ['list'],
    ['html', { outputFolder: '../../qa/reports/playwright-html', open: 'never' }],
    ['junit', { outputFile: '../../qa/reports/playwright-junit.xml' }],
    ['./reporters/module-checklist-reporter.ts'],
  ],
  outputDir: '../../qa/artifacts/playwright',
  use: {
    baseURL: process.env.APP_BASE_URL || undefined,
    headless,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 45_000,
    launchOptions: {
      slowMo,
      args: ['--host-resolver-rules=MAP localhost 127.0.0.1'],
    },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
