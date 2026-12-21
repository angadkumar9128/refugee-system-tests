import { test, expect } from '../../fixtures/base-test';
const bridge = process.env.BRIDGE_API_URL ?? 'http://127.0.0.1:8395';
const bank = process.env.EXAMPLE_BANK_API_URL ?? 'http://127.0.0.1:8396';

test.describe('G2P Bridge module — partner and bank contracts', () => {
  test('BRG-001 Bridge Partner API health', async ({ request }) => { expect((await request.get(bridge + '/ping')).status()).toBe(200); });
  test('BRG-002 Example Bank Simulator health', async ({ request }) => { expect((await request.get(bank + '/ping')).status()).toBe(200); });
  test('BRG-003 Bridge OpenAPI required partner routes', async ({ request }) => {
    const response = await request.get(bridge + '/openapi.json', { timeout: 30_000 });
    expect(response.status()).toBe(200);
    const paths = (await response.json()).paths ?? {};
    const required = ['/create_disbursement_envelopes', '/create_disbursements', '/cancel_disbursement_envelope', '/amend_disbursement_envelope', '/cancel_disbursements', '/get_disbursement_envelope_status', '/get_disbursement_batch_control', '/upload_mt940'];
    for (const route of required) expect(paths, 'Missing route ' + route).toHaveProperty(route);
  });
  test('BRG-004 Example Bank OpenAPI funds and payment routes', async ({ request }) => {
    const response = await request.get(bank + '/openapi.json', { timeout: 30_000 });
    expect(response.status()).toBe(200);
    const paths = (await response.json()).paths ?? {};
    for (const route of ['/check_funds', '/block_funds', '/initiate_payment', '/generate_account_statement']) expect(paths, 'Missing route ' + route).toHaveProperty(route);
  });
  test('BRG-007 Bridge and Example Bank API docs render', async ({ page }) => {
    for (const url of [bridge + '/docs', bank + '/docs']) {
      const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
      expect(response?.status()).toBe(200);
      await expect(page.locator('.swagger-ui')).toBeVisible();
    }
  });
  test('BRG-005 malformed partner requests are rejected before processing', async ({ request }) => {
    for (const route of ['/create_disbursement_envelopes', '/create_disbursements', '/get_disbursement_envelope_status']) {
      const response = await request.post(bridge + route, { data: {} });
      expect([400, 422], route + ' should reject invalid input').toContain(response.status());
    }
  });
});
