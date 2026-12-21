import { test, expect } from '../../fixtures/base-test';
import { getWithTransientRetry, waitForAppShell } from '../../helpers/waits';

const api = process.env.DASHBOARD_API_URL ?? 'http://127.0.0.1:8480';
const dashboards = [
  { id: 'DASH-002', name: 'Registry', url: process.env.REGISTRY_DASHBOARD_URL ?? 'http://127.0.0.1:8481' },
  { id: 'DASH-003', name: 'PBMS', url: process.env.PBMS_DASHBOARD_URL ?? 'http://127.0.0.1:8482' },
  { id: 'DASH-004', name: 'Bridge', url: process.env.BRIDGE_DASHBOARD_URL ?? 'http://127.0.0.1:8483' },
];
const endpoints = [
  '/api/registry/filters', '/api/registry/kpis', '/api/registry/charts/legal-status',
  '/api/registry/charts/age-bands', '/api/registry/charts/gender', '/api/registry/charts/top-countries',
  '/api/pbms/filters', '/api/pbms/kpis', '/api/pbms/charts/cycle-breakdown',
  '/api/pbms/charts/status-donut', '/api/pbms/charts/entitlement-bands',
  '/api/bridge/filters', '/api/bridge/kpis', '/api/bridge/charts/payment-stage',
  '/api/bridge/charts/daily-disbursed', '/api/bridge/charts/recon-errors',
];
const piiKey = /"(given_name|first_name|last_name|functional_record_id|internal_record_id|foundational_id|beneficiary_id|bank_account_number|financial_address)"\s*:/i;

test.describe('Refugee System dashboards', () => {
  test('DASH-001 aggregate API is healthy and returns valid JSON without direct identifiers', async ({ request, qa }) => {
    await qa.step('Check dashboard API liveness', async () => {
      const ping = await getWithTransientRetry(request, api + '/ping');
      expect(ping.status()).toBe(200);
    });
    await qa.step('Check aggregate filters, KPIs and chart endpoints', async () => {
      for (const endpoint of endpoints) {
        const response = await getWithTransientRetry(request, api + endpoint);
        expect(response.status(), endpoint).toBe(200);
        const body = await response.text();
        expect(body, endpoint).not.toMatch(piiKey);
        expect(() => JSON.parse(body), endpoint).not.toThrow();
      }
    });
  });
  for (const dashboard of dashboards) {
    test(`${dashboard.id} ${dashboard.name} dashboard UI renders`, async ({ page }) => {
      const health = await page.request.get(dashboard.url + '/healthz');
      expect(health.status()).toBe(200);
      const response = await page.goto(dashboard.url, { waitUntil: 'domcontentloaded', timeout: 45_000 });
      expect(response?.status()).toBe(200);
      await waitForAppShell(page);
      await expect(page.locator('#root')).toBeAttached();
    });
  }
});
