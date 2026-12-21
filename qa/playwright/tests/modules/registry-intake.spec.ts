import { test, expect } from '../../fixtures/base-test';
import { RegistrySubmissionsPage } from '../../pages/registry-submissions.page';
import { waitForAppShell } from '../../helpers/waits';

const registryUi = process.env.REGISTRY_UI_URL ?? 'http://127.0.0.1:3150';
const password = process.env.REFUGEE_DEMO_USER_PASSWORD;

test.describe('Registry — intake workflow', () => {
  test('REG-010 authenticated staff can reach submissions and start a blank Refugee Intake', async ({ page, qa }) => {
    test.skip(!password, 'Set REFUGEE_DEMO_USER_PASSWORD in the QA environment file.');
    test.setTimeout(120_000);

    await qa.step('Open Registry staff portal and complete Keycloak login', async () => {
      await page.goto(new URL('/en', registryUi).toString(), { waitUntil: 'domcontentloaded', timeout: 45_000 });
      await expect(page).toHaveURL(/8280.*realms\/refugee|3150/, { timeout: 30_000 });
      if (page.url().includes(':8280')) {
        await page.getByLabel('Username or email').fill(process.env.REGISTRY_STAFF_USERNAME ?? 'staff');
        await page.locator('input[name="password"]').fill(password!);
        await page.getByRole('button', { name: /sign in/i }).click();
        await page.waitForURL(url => url.port === '3150', { timeout: 60_000 });
      }
      await waitForAppShell(page);
    });

    const submissions = new RegistrySubmissionsPage(page);
    await qa.step('Open Refugees — Form Submissions', async () => {
      await submissions.open(registryUi);
      await expect(page).toHaveURL(/tasks\/intake-form/);
    });

    await qa.step('Start a new submission and choose Refugee Intake', async () => {
      await submissions.startNewRefugeeIntake();
      await expect(page).toHaveURL(/intake-form\/refugee\/new/i);
    });

    await qa.step('Verify a fresh form shell is visible without submitting data', async () => {
      await expect(page.locator('form').first()).toBeVisible({ timeout: 30_000 });
      await expect(page.locator('body')).toContainText(/personal identity|given name|first name/i);
    });
  });
});
