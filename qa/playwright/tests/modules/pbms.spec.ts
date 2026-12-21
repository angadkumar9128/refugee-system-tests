import { test, expect } from '../../fixtures/base-test';
const staffApi = process.env.PBMS_STAFF_API_URL ?? 'http://127.0.0.1:8350';
const odooUrl = process.env.PBMS_ODOO_URL ?? 'http://127.0.0.1:8369';

test.describe('PBMS module — service and login contracts', () => {
  test('PBMS-001 Staff API health', async ({ request }) => { expect((await request.get(staffApi + '/ping')).status()).toBe(200); });
  test('PBMS-002 Staff API OpenAPI contract', async ({ request }) => {
    const response = await request.get(staffApi + '/openapi.json', { timeout: 30_000 });
    expect(response.status()).toBe(200);
    const spec = await response.json();
    expect(spec.openapi).toBeTruthy();
    expect(Object.keys(spec.paths ?? {}).length).toBeGreaterThan(0);
  });
  test('PBMS-003 Odoo SSO entry opens the configured login page', async ({ page }) => {
    const response = await page.goto(odooUrl + '/web/login', { waitUntil: 'domcontentloaded' });
    expect(response).not.toBeNull();
    expect(response!.status()).toBe(200);
    await expect(page.locator('body')).not.toBeEmpty();
    await expect(page).toHaveURL(/8369|8280/);
  });
  test('PBMS-004 Odoo SSO login controls render', async ({ page }) => {
    await page.goto(odooUrl + '/web/login', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('input[name="username"]')).toBeVisible();
    await expect(page.locator('input[name="password"]')).toBeVisible();
    await expect(page.locator('#kc-login')).toBeVisible();
    await expect(page).toHaveTitle(/sign in/i);
  });
});
