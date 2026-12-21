import { test, expect, type APIRequestContext } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config({
  path: path.resolve(__dirname, '../../../../repositories/Refugee-Registry/.env'),
  override: false
});

const registry = 'http://127.0.0.1:8271';
const mds = 'http://127.0.0.1:8249';
const iam = 'http://127.0.0.1:8220';
const awe = 'http://127.0.0.1:8230';
const idgen = 'http://127.0.0.1:8240';
const sparMapper = 'http://127.0.0.1:8390';
const sparBene = 'http://127.0.0.1:8391';
const bridge = 'http://127.0.0.1:8395';
const bank = 'http://127.0.0.1:8396';
const dashboard = 'http://127.0.0.1:8480';

async function expectOk(request: APIRequestContext, url: string) {
  const response = await request.get(url, { timeout: 15_000 });
  expect(response.status(), url).toBe(200);
  return response;
}

test.describe('REFUGEE-SYSTEM backend services', () => {
  test('Registry, IAM, AWE, ID Generator and Keycloak are healthy', async ({ request }) => {
    await expectOk(request, `${registry}/ping`);
    await expectOk(request, `${mds}/ping`);
    await expectOk(request, `${iam}/ping`);
    await expectOk(request, `${awe}/v1/awe/health`);
    await expectOk(request, `${idgen}/v1/idgenerator/health`);
    const oidc = await expectOk(request, 'http://127.0.0.1:8280/realms/refugee/.well-known/openid-configuration');
    const metadata = await oidc.json();
    expect(metadata.issuer).toContain('/realms/refugee');
    expect(metadata.authorization_endpoint).toContain('/protocol/openid-connect/auth');
  });

  test('SPAR mapper and beneficiary APIs are healthy and expose docs', async ({ request }) => {
    await expectOk(request, `${sparMapper}/ping`);
    await expectOk(request, `${sparMapper}/docs`);
    await expectOk(request, `${sparBene}/ping`);
    await expectOk(request, `${sparBene}/docs`);
  });

  test('G2P Bridge and Example Bank APIs are healthy and expose docs', async ({ request }) => {
    await expectOk(request, `${bridge}/ping`);
    await expectOk(request, `${bridge}/docs`);
    await expectOk(request, `${bank}/ping`);
    await expectOk(request, `${bank}/docs`);
  });

  test('PBMS staff API and Odoo login are available', async ({ request }) => {
    await expectOk(request, 'http://127.0.0.1:8350/ping');
    const response = await request.get('http://127.0.0.1:8369/web/login');
    expect(response.status()).toBe(200);
    expect((await response.text()).toLowerCase()).toContain('odoo');
  });

  test('Dashboard aggregate API endpoints return successful PII-safe JSON', async ({ request }) => {
    const endpoints = [
      '/ping',
      '/api/registry/filters', '/api/registry/kpis',
      '/api/registry/charts/legal-status', '/api/registry/charts/age-bands',
      '/api/registry/charts/gender', '/api/registry/charts/top-countries',
      '/api/registry/charts/districts', '/api/registry/charts/composition',
      '/api/pbms/filters', '/api/pbms/kpis',
      '/api/pbms/charts/cycle-breakdown', '/api/pbms/charts/status-donut',
      '/api/pbms/charts/entitlement-bands', '/api/pbms/charts/top-programmes',
      '/api/pbms/charts/stage-summary', '/api/pbms/charts/trend',
      '/api/pbms/beneficiaries/filters', '/api/pbms/beneficiaries/summary',
      '/api/bridge/filters', '/api/bridge/kpis',
      '/api/bridge/charts/payment-stage', '/api/bridge/charts/daily-disbursed',
      '/api/bridge/charts/recon-errors', '/api/bridge/charts/ledger-layers',
      '/api/bridge/charts/envelopes-overview', '/api/bridge/charts/programme-cycle',
      '/api/bridge/charts/spar-details', '/api/bridge/charts/by-region'
    ];
    const forbiddenKeys = /"(given_name|first_name|middle_name|last_name|record_name|functional_record_id|internal_record_id|foundational_id|beneficiary_id|disbursement_id|registrant_id|bank_account_number|financial_address|fa_value)"\s*:/i;
    for (const endpoint of endpoints) {
      const response = await expectOk(request, `${dashboard}${endpoint}`);
      const body = await response.text();
      expect(body, endpoint).not.toMatch(forbiddenKeys);
      expect(() => JSON.parse(body), endpoint).not.toThrow();
    }
  });
});

test.describe('REFUGEE-SYSTEM user interfaces', () => {
  test('REG-008 Registry Staff UI redirects to Keycloak and completes staff sign-in', async ({ page }) => {
    test.setTimeout(90_000);
    const password = process.env.REFUGEE_DEMO_USER_PASSWORD;
    test.skip(!password, 'REFUGEE_DEMO_USER_PASSWORD is missing from Refugee-Registry/.env');

    const response = await page.goto('http://localhost:3150/en', { waitUntil: 'domcontentloaded' });
    expect(response).not.toBeNull();
    expect(response!.status()).toBe(200);

    await expect(page).toHaveURL(/localhost:8280\/realms\/refugee\/protocol\/openid-connect\/auth/, { timeout: 30_000 });
    await expect(page.getByLabel('Username or email')).toBeVisible();
    await page.getByLabel('Username or email').fill('staff');
    await page.locator('input[name="password"]').fill(password!);
    await page.getByRole('button', { name: 'Sign In' }).click({ timeout: 60_000 });

    await page.waitForURL(url => url.port === '3150', { timeout: 60_000 });
    await expect(page.locator('body')).not.toBeEmpty();
    const visibleTextLength = await page.locator('body').evaluate(element => element.textContent?.trim().length ?? 0);
    expect(visibleTextLength).toBeGreaterThan(10);
  });

  const pages = [
    { name: 'PBMS Odoo UI', url: 'http://127.0.0.1:8369/web/login', expected: 200 },
    { name: 'Registry Dashboard UI', url: 'http://127.0.0.1:8481/', expected: 200 },
    { name: 'PBMS Dashboard UI', url: 'http://127.0.0.1:8482/', expected: 200 },
    { name: 'Bridge Dashboard UI', url: 'http://127.0.0.1:8483/', expected: 200 },
    { name: 'Staff Portal Hub', url: 'http://127.0.0.1:5173/', expected: 200 }
  ];

  for (const target of pages) {
    test(`${target.name} renders a non-empty page`, async ({ page }) => {
      const response = await page.goto(target.url, { waitUntil: 'domcontentloaded' });
      expect(response, target.name).not.toBeNull();
      expect(response!.status(), target.name).toBe(target.expected);
      await expect(page.locator('body')).not.toBeEmpty();
      const textLength = await page.locator('body').evaluate(element => element.textContent?.trim().length ?? 0);
      expect(textLength, target.name).toBeGreaterThan(10);
    });
  }
});
