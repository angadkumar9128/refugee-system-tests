import { test, expect } from '../../fixtures/base-test';
import { RegistrySubmissionsPage } from '../../pages/registry-submissions.page';
import { waitForAppShell } from '../../helpers/waits';

const registryUi = process.env.REGISTRY_UI_URL ?? 'http://127.0.0.1:3150';
const keycloakAdminUsername = process.env.KEYCLOAK_ADMIN_USERNAME ?? 'admin';
const keycloakAdminPassword = process.env.KEYCLOAK_ADMIN_PASSWORD;
const staffUsername = process.env.REGISTRY_STAFF_USERNAME ?? 'staff';
const staffPassword = process.env.REGISTRY_STAFF_PASSWORD ?? process.env.REFUGEE_DEMO_USER_PASSWORD;

type LoginCandidate = { username: string; password: string };

async function completeKeycloakLogin(
  page: import('@playwright/test').Page,
  candidates: LoginCandidate[],
  targetUrl: string,
  successSelector: string
): Promise<boolean> {
  for (const candidate of candidates) {
    if (!page.url().includes(':8280')) {
      const alreadyAllowed = await page
        .locator(successSelector)
        .waitFor({ state: 'visible', timeout: 2_000 })
        .then(() => true)
        .catch(() => false);
      if (alreadyAllowed) return true;

      const alreadyDenied = await page
        .getByRole('heading', { name: /access denied/i })
        .waitFor({ state: 'visible', timeout: 3_000 })
        .then(() => true)
        .catch(() => false);
      if (alreadyDenied) {
        await page.context().clearCookies();
        try {
          await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 45_000 });
        } catch (error) {
          if (!String(error).includes('ERR_ABORTED')) throw error;
        }
        await page.waitForURL((url) => url.port === '8280', { timeout: 15_000 }).catch(() => false);
      }
    }

    if (!page.url().includes(':8280')) continue;
    await page.getByLabel('Username or email').fill(candidate.username);
    await page.locator('input[name="password"]').fill(candidate.password);
    await page.getByRole('button', { name: /sign in/i }).click();

    const leftKeycloak = await page
      .waitForURL((url) => url.port !== '8280', { timeout: 25_000 })
      .then(() => true)
      .catch(() => false);
    if (!leftKeycloak) {
      const loginMessages = await page
        .locator('#input-error, .kc-feedback-text, [role="alert"]')
        .allTextContents()
        .catch(() => []);
      console.log(`[REG-AUTH] Keycloak login for ${candidate.username} did not complete; messages=${loginMessages.join(' | ') || 'none'}; url=${page.url()}`);
      await page.reload({ waitUntil: 'domcontentloaded' });
      continue;
    }

    const returnedToFinalApp = await page
      .waitForURL((url) => url.port === '3150' || url.port === '8280', { timeout: 15_000 })
      .then(() => true)
      .catch(() => false);
    if (!returnedToFinalApp || page.url().includes(':8280')) {
      const loginMessages = await page
        .locator('#input-error, .kc-feedback-text, [role="alert"]')
        .allTextContents()
        .catch(() => []);
      console.log(`[REG-AUTH] ${candidate.username} did not return to Registry; messages=${loginMessages.join(' | ') || 'none'}; url=${page.url()}`);
      await page.reload({ waitUntil: 'domcontentloaded' });
      continue;
    }

    console.log(`[REG-AUTH] ${candidate.username} completed Keycloak authentication; callback-url=${page.url()}`);
    const denied = await page
      .getByRole('heading', { name: /access denied/i })
      .waitFor({ state: 'visible', timeout: 5_000 })
      .then(() => true)
      .catch(() => false);
    if (denied) {
      console.log(`[REG-010] ${candidate.username} authenticated but Registry IAM denied access to intake submissions.`);
      await page.context().clearCookies();
      try {
        await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 45_000 });
      } catch (error) {
        if (!String(error).includes('ERR_ABORTED')) throw error;
      }
      await page.waitForURL((url) => url.port === '8280', { timeout: 15_000 }).catch(() => false);
      continue;
    }

    const successVisible = await page
      .locator(successSelector)
      .waitFor({ state: 'visible', timeout: 15_000 })
      .then(() => true)
      .catch(() => false);
    if (successVisible) {
      console.log(`[REG-010] ${candidate.username} reached the expected Registry page.`);
      return true;
    }
    console.log(`[REG-010] ${candidate.username} returned to ${page.url()} without an intake access result.`);
  }

  return false;
}

test.describe('Registry — intake workflow', () => {
  test('REG-010 staff can reach the Intake Form Submissions page with admin-first/staff fallback', async ({ page, qa }) => {
    test.skip(!keycloakAdminPassword && !staffPassword, 'Set KEYCLOAK_ADMIN_PASSWORD or REGISTRY_STAFF_PASSWORD in the QA environment file.');
    test.setTimeout(120_000);

    const candidates = [
      { username: keycloakAdminUsername, password: keycloakAdminPassword },
      { username: staffUsername, password: staffPassword },
    ].filter((candidate) => Boolean(candidate.password)) as LoginCandidate[];
    const submissions = new RegistrySubmissionsPage(page);
    const targetUrl = new URL('/en/tasks/intake-form', registryUi).toString();

    await qa.step('Open Refugees — Form Submissions using admin-first/staff fallback', async () => {
      await submissions.open(registryUi);
      const loggedIn = await completeKeycloakLogin(
        page,
        candidates,
        targetUrl,
        'text=Intake Form Submissions'
      );
      expect(loggedIn, 'Staff should reach the Intake Form Submissions page using the configured fallback.').toBe(true);
      await waitForAppShell(page);
      await expect(page).toHaveURL(/tasks\/intake-form/);
      await expect(page.getByText('Intake Form Submissions', { exact: true })).toBeVisible();
      await expect(page.getByRole('textbox', { name: /Search My Tasks/i })).toBeVisible();
    });
  });

  test('REG-011 staff can open a Refugee Intake form for an existing demo case', async ({ page, qa }) => {
    test.skip(!keycloakAdminPassword && !staffPassword, 'Set KEYCLOAK_ADMIN_PASSWORD or REGISTRY_STAFF_PASSWORD in the QA environment file.');
    test.setTimeout(120_000);

    const candidates = [
      { username: keycloakAdminUsername, password: keycloakAdminPassword },
      { username: staffUsername, password: staffPassword },
    ].filter((candidate) => Boolean(candidate.password)) as LoginCandidate[];
    const targetUrl = new URL(
      '/en/intake-form/refugee/new/c0000000-0000-0000-0000-000000000002',
      registryUi
    ).toString();

    await qa.step('Open the direct Refugee Intake form route using admin-first/staff fallback', async () => {
      page.on('response', async (response) => {
        if (response.status() !== 403) return;
        const pathname = new URL(response.url()).pathname;
        const payload = await response.json().catch(() => null);
        const code = payload?.code ?? payload?.errorCode ?? payload?.errors?.[0]?.code ?? '';
        const message = payload?.message ?? payload?.detail ?? payload?.errors?.[0]?.message ?? '';
        console.log(`[REG-011] HTTP 403 ${pathname} code=${code} message=${message}`);
      });
      await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 45_000 });
      const loggedIn = await completeKeycloakLogin(page, candidates, targetUrl, 'text=Form Details');
      expect(loggedIn, 'Staff should be able to open the Refugee Intake form for the demo case.').toBe(true);
      await expect(page).toHaveURL(/intake-form\/refugee\/new/i);
      await expect(page.getByRole('heading', { name: 'Form Details' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Submit' })).toBeDisabled();
      await page.getByRole('button', { name: 'Form Details' }).click();
      await expect(page.locator('body')).toContainText(/personal identity|given name|first name/i);
    });
  });
});
