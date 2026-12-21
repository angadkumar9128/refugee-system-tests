import { test, expect } from '../../fixtures/base-test';
import { randomUUID } from 'node:crypto';
const mapper = process.env.SPAR_MAPPER_URL ?? 'http://127.0.0.1:8390';
const beneficiary = process.env.SPAR_BENEFICIARY_URL ?? 'http://127.0.0.1:8391';
function header(requestId: string) { return { sender_app_mnemonic: 'refugee-spar-playwright', sender_app_url: '', request_id: requestId, request_timestamp: new Date().toISOString() }; }
function payload(operation: string, item: Record<string, unknown>) {
  const requestPayload: Record<string, unknown> = { transaction_id: 'tx-' + randomUUID().slice(0, 12) };
  requestPayload[operation + '_request'] = [item];
  return { request_header: header(operation + '-' + randomUUID().slice(0, 12)), request_body: { request_payload: requestPayload } };
}
function resultItem(body: any, operation: string) {
  const items = body?.response_body?.response_payload?.[operation + '_response'];
  expect(Array.isArray(items), 'Expected ' + operation + ' response array').toBeTruthy();
  expect(items).toHaveLength(1);
  return items[0];
}

test.describe('SPAR module — mapper and beneficiary APIs', () => {
  test('SPAR-001 Mapper API health', async ({ request }) => { expect((await request.get(mapper + '/ping')).status()).toBe(200); });
  test('SPAR-002 Mapper OpenAPI lifecycle routes', async ({ request }) => {
    const response = await request.get(mapper + '/openapi.json', { timeout: 30_000 });
    expect(response.status()).toBe(200);
    const paths = (await response.json()).paths ?? {};
    for (const route of ['/mapper/link', '/mapper/resolve', '/mapper/update', '/mapper/unlink']) expect(paths).toHaveProperty(route);
  });
  test('SPAR-003 Beneficiary Portal API health', async ({ request }) => { expect((await request.get(beneficiary + '/ping')).status()).toBe(200); });
  test('SPAR-004 Beneficiary Portal OpenAPI', async ({ request }) => {
    const response = await request.get(beneficiary + '/openapi.json', { timeout: 30_000 });
    expect(response.status()).toBe(200);
    expect(Object.keys((await response.json()).paths ?? {}).length).toBeGreaterThan(0);
  });
  test('SPAR-007 Mapper and Beneficiary API documentation render', async ({ page }) => {
    for (const url of [mapper + '/docs', beneficiary + '/docs']) {
      const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
      expect(response?.status()).toBe(200);
      await expect(page.locator('.swagger-ui')).toBeVisible();
    }
  });
  test('SPAR-005 synthetic mapping lifecycle: link, duplicate, resolve, update, unlink', async ({ request, qa }) => {
    test.setTimeout(90_000);
    const syntheticId = 'pw-e2e-' + randomUUID();
    const before = '900' + randomUUID().replace(/\D/g, '').padEnd(12, '1').slice(0, 12);
    const after = '800' + randomUUID().replace(/\D/g, '').padEnd(12, '2').slice(0, 12);
    const fa = (account: string) => ({ strategy_id: 5, fa_type: 'BANK', bank_name: 'EXAMPLE-BANK', bank_code: 'EXAMPLE-BANK', branch_name: 'MAIN', branch_code: 'MAIN', account_number: account });
    let linked = false;
    try {
      await qa.step('Create unique synthetic mapping', async () => {
        const response = await request.post(mapper + '/mapper/link', { data: payload('link', { reference_id: 'pw-link', timestamp: new Date().toISOString(), id: syntheticId, fa: fa(before), name: 'Playwright Synthetic Beneficiary', phone_number: '+256700000001' }) });
        expect(response.status()).toBe(200);
        expect(resultItem(await response.json(), 'link').status).toBe('succ');
        linked = true;
      });
      await qa.step('Verify duplicate link is rejected', async () => {
        const duplicate = await request.post(mapper + '/mapper/link', { data: payload('link', { reference_id: 'pw-link-duplicate', timestamp: new Date().toISOString(), id: syntheticId, fa: fa(before), name: 'Playwright Synthetic Beneficiary' }) });
        expect(duplicate.status()).toBe(200);
        expect(resultItem(await duplicate.json(), 'link').status).toBe('rjct');
      });
      await qa.step('Resolve and verify the original FA', async () => {
        const resolved = await request.post(mapper + '/mapper/resolve', { data: payload('resolve', { reference_id: 'pw-resolve', timestamp: new Date().toISOString(), id: syntheticId, scope: 'details' }) });
        expect(resolved.status()).toBe(200);
        expect(resultItem(await resolved.json(), 'resolve').fa.account_number).toBe(before);
      });
      await qa.step('Update mapping and verify persistence', async () => {
        const updated = await request.post(mapper + '/mapper/update', { data: payload('update', { reference_id: 'pw-update', timestamp: new Date().toISOString(), id: syntheticId, fa: fa(after), name: 'Playwright Synthetic Updated Beneficiary' }) });
        expect(updated.status()).toBe(200);
        expect(resultItem(await updated.json(), 'update').status).toBe('succ');
        const resolved = await request.post(mapper + '/mapper/resolve', { data: payload('resolve', { reference_id: 'pw-resolve-updated', timestamp: new Date().toISOString(), id: syntheticId, scope: 'details' }) });
        expect(resultItem(await resolved.json(), 'resolve').fa.account_number).toBe(after);
      });
      await qa.step('Unlink and verify mapping is absent', async () => {
        const unlinked = await request.post(mapper + '/mapper/unlink', { data: payload('unlink', { reference_id: 'pw-unlink', timestamp: new Date().toISOString(), id: syntheticId }) });
        expect(unlinked.status()).toBe(200);
        expect(resultItem(await unlinked.json(), 'unlink').status).toBe('succ');
        linked = false;
        const absent = await request.post(mapper + '/mapper/resolve', { data: payload('resolve', { reference_id: 'pw-resolve-unlinked', timestamp: new Date().toISOString(), id: syntheticId, scope: 'details' }) });
        expect(resultItem(await absent.json(), 'resolve').status_reason_code).toBe('succ.fa.not_linked_to_id');
      });
    } finally {
      if (linked) await request.post(mapper + '/mapper/unlink', { data: payload('unlink', { reference_id: 'pw-cleanup', timestamp: new Date().toISOString(), id: syntheticId }), timeout: 15_000 }).catch(() => undefined);
    }
  });
});
