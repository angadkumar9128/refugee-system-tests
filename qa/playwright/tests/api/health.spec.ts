import { test, expect } from '@playwright/test';

const apiBaseUrl = process.env.API_BASE_URL;
const healthPath = process.env.API_HEALTH_PATH;

test.describe('Configured API availability checks', () => {
  test('configured health endpoint responds successfully', async ({ request }) => {
    test.skip(!apiBaseUrl || !healthPath, 'Set API_BASE_URL and API_HEALTH_PATH only after confirming the real endpoint.');
    const response = await request.get(new URL(healthPath!, apiBaseUrl!).toString());
    expect(response.status()).toBeLessThan(400);
  });
});
