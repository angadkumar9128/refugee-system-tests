import { test, expect } from '../../fixtures/base-test';
const staffApi = process.env.REGISTRY_STAFF_API_URL ?? 'http://127.0.0.1:8271';
const mdsApi = process.env.REGISTRY_MDS_API_URL ?? 'http://127.0.0.1:8249';
const iamApi = process.env.REGISTRY_IAM_API_URL ?? 'http://127.0.0.1:8220';
const aweApi = process.env.REGISTRY_AWE_API_URL ?? 'http://127.0.0.1:8230';
const idgenApi = process.env.REGISTRY_IDGEN_API_URL ?? 'http://127.0.0.1:8240';
const keycloak = process.env.KEYCLOAK_URL ?? 'http://127.0.0.1:8280';
const realm = process.env.REFUGEE_KEYCLOAK_REALM ?? 'refugee';

test.describe('Registry module — service and identity contracts', () => {
  test('REG-001 Registry Staff API health', async ({ request }) => { expect((await request.get(staffApi + '/ping')).status()).toBe(200); });
  test('REG-002 Master Data API health', async ({ request }) => { expect((await request.get(mdsApi + '/ping')).status()).toBe(200); });
  test('REG-003 IAM Staff API health', async ({ request }) => { expect((await request.get(iamApi + '/ping')).status()).toBe(200); });
  test('REG-004 AWE health', async ({ request }) => { expect((await request.get(aweApi + '/v1/awe/health')).status()).toBe(200); });
  test('REG-005 ID Generator health', async ({ request }) => { expect((await request.get(idgenApi + '/v1/idgenerator/health')).status()).toBe(200); });
  test('REG-006 Keycloak refugee realm OIDC metadata', async ({ request }) => {
    const response = await request.get(keycloak + '/realms/' + realm + '/.well-known/openid-configuration');
    expect(response.status()).toBe(200);
    const metadata = await response.json();
    expect(metadata.issuer).toContain('/realms/' + realm);
    expect(metadata.authorization_endpoint).toContain('/protocol/openid-connect/auth');
    expect(metadata.token_endpoint).toContain('/protocol/openid-connect/token');
  });
  test('REG-007 Registry Staff UI opens Keycloak sign-in', async ({ page }) => {
    const response = await page.goto(process.env.REGISTRY_UI_URL ?? 'http://127.0.0.1:3150/en', { waitUntil: 'domcontentloaded' });
    expect(response).not.toBeNull();
    expect(response!.status()).toBe(200);
    await expect(page).toHaveURL(/8280.*realms\/refugee|localhost:3150/);
    if (page.url().includes(':8280')) await expect(page.getByLabel('Username or email')).toBeVisible();
  });
});
