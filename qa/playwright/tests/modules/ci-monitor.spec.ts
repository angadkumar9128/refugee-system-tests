import { test, expect } from '../../fixtures/base-test';
import { waitForAppShell } from '../../helpers/waits';

test.describe('CI/CD Monitor reporting surface', () => {
  test('CICD-001 configured report viewer opens and renders', async ({ page }) => {
    const reportUrl = process.env.CI_MONITOR_REPORT_URL;
    test.skip(!reportUrl, 'CI Monitor is a report-generation service, not a standalone web app; set CI_MONITOR_REPORT_URL to test a published report viewer.');
    const response = await page.goto(reportUrl!, { waitUntil: 'domcontentloaded', timeout: 45_000 });
    expect(response?.status()).toBe(200);
    await waitForAppShell(page);
    await expect(page.locator('body')).toContainText(/workflow|repository|report|validation/i);
  });
});
