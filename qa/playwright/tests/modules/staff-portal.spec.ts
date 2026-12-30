import { test, expect } from '../../fixtures/base-test';
import type { Page } from '@playwright/test';

const hub = process.env.STAFF_PORTAL_URL ?? 'http://localhost:5173';
const staffUsername = process.env.HUB_STAFF_USERNAME;
const staffPassword = process.env.HUB_STAFF_PASSWORD;
const approverUsername = process.env.HUB_APPROVER_USERNAME;
const approverPassword = process.env.HUB_APPROVER_PASSWORD;
const adminUsername = process.env.HUB_ADMIN_USERNAME;
const adminPassword = process.env.HUB_ADMIN_PASSWORD;

async function signIn(page: Page, username: string, password: string): Promise<void> {
  await page.goto(hub, { waitUntil: 'domcontentloaded', timeout: 45_000 });
  const loginForm = await page.locator('#username').waitFor({ state: 'visible', timeout: 15_000 }).then(() => true).catch(() => false);
  if (loginForm) {
    await page.locator('#username').fill(username);
    await page.locator('#password').fill(password);
    await page.locator('input[type="submit"], button[type="submit"]').first().click();
    await page.waitForURL(url => url.origin === new URL(hub).origin, { timeout: 30_000 });
  }
  await expect(page.getByText(/Welcome back,/)).toBeVisible({ timeout: 20_000 });
}

test.describe('Staff Portal Hub - authenticated role-aware navigation', () => {
  test('HUB-001 staff user sees only the primary applications granted to the staff role', async ({ page, qa }) => {
    test.skip(!staffUsername || !staffPassword, 'Set HUB_STAFF_USERNAME and HUB_STAFF_PASSWORD in the ignored local QA .env to run credentialed Hub tests.');
    await qa.step('Authenticate as the configured staff test user', async () => {
      await signIn(page, staffUsername!, staffPassword!);
    });
    await qa.step('Verify the staff home-page application cards', async () => {
      await expect(page.getByRole('link', { name: 'Open Intake Form' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Open Registry' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Open PBMS' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Open Dashboard' })).toBeVisible();
      await expect(page.locator('strong').filter({ hasText: 'Staff Registrar' })).toHaveText('Staff Registrar');
    });
  });

  test('HUB-002 Dashboard opens a separate page with the three configured child destinations', async ({ page, qa, request }) => {
    test.skip(!staffUsername || !staffPassword, 'Set HUB_STAFF_USERNAME and HUB_STAFF_PASSWORD in the ignored local QA .env to run credentialed Hub tests.');
    await signIn(page, staffUsername!, staffPassword!);
    await qa.step('Open the Dashboard parent card', async () => {
      await page.goto(new URL('/dashboard', hub).toString(), { waitUntil: 'domcontentloaded' });
      await expect(page.getByText('DASHBOARDS', { exact: true })).toBeVisible();
    });
    const expected = [
      { label: 'Register Dashboard', port: '8481' },
      { label: 'Beneficiary Dashboard', port: '8482' },
      { label: 'G2P Bridge', port: '8483' },
    ];
    await qa.step('Verify the three child links and their local destinations', async () => {
      for (const item of expected) {
        const link = page.getByRole('link', { name: `Open ${item.label}` });
        await expect(link).toBeVisible();
        const href = await link.getAttribute('href');
        expect(href).toBeTruthy();
        const destination = new URL(href!);
        expect(['http:', 'https:']).toContain(destination.protocol);
        expect(['localhost', '127.0.0.1']).toContain(destination.hostname);
        expect(destination.port).toBe(item.port);
        const response = await request.get(destination.toString(), { timeout: 20_000 });
        expect(response.status(), `${item.label} endpoint`).toBe(200);
      }
    });
  });

  test('HUB-003 approver cannot see Intake Form or Dashboard', async ({ page, qa }) => {
    test.skip(!approverUsername || !approverPassword, 'Set HUB_APPROVER_USERNAME and HUB_APPROVER_PASSWORD in the ignored local QA .env to run role-denial coverage.');
    await qa.step('Authenticate as the approver test user', async () => {
      await signIn(page, approverUsername!, approverPassword!);
    });
    await qa.step('Verify application cards are filtered by the approver roles', async () => {
      await expect(page.getByRole('link', { name: 'Open Registry' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Open PBMS' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Open Intake Form' })).toHaveCount(0);
      await expect(page.getByRole('link', { name: 'Open Dashboard' })).toHaveCount(0);
    });
    await qa.step('Verify direct Dashboard route is denied', async () => {
      await page.goto(new URL('/dashboard', hub).toString(), { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('alert').getByText('Access denied')).toBeVisible();
      await expect(page.getByRole('link', { name: /Register Dashboard|Beneficiary Dashboard|G2P Bridge/ })).toHaveCount(0);
    });
  });

  test('HUB-004 portal admin can access all configured applications', async ({ page, qa }) => {
    test.skip(!adminUsername || !adminPassword, 'Set HUB_ADMIN_USERNAME and HUB_ADMIN_PASSWORD to run administrator access coverage.');
    await qa.step('Authenticate as the portal administrator', async () => {
      await signIn(page, adminUsername!, adminPassword!);
    });
    await qa.step('Verify all primary applications are available to the administrator', async () => {
      for (const name of ['Open Intake Form', 'Open Registry', 'Open PBMS', 'Open Dashboard']) {
        await expect(page.getByRole('link', { name })).toBeVisible();
      }
    });
  });
});
