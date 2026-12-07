import { test, expect } from '@playwright/test';

const appBaseUrl = process.env.APP_BASE_URL;

test.describe('Configured application smoke checks', () => {
  test('application base URL responds successfully', async ({ page }) => {
    test.skip(!appBaseUrl, 'Set APP_BASE_URL in the workspace .env to enable this check.');
    const response = await page.goto(appBaseUrl!, { waitUntil: 'domcontentloaded' });
    expect(response, 'The application should return an HTTP response').not.toBeNull();
    expect(response!.status(), 'The application root should return a successful status').toBeLessThan(400);
  });
});
