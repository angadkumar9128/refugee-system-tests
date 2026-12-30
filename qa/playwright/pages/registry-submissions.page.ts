import { expect, type Locator, type Page } from '@playwright/test';
import { waitForAppShell } from '../helpers/waits';
export class RegistrySubmissionsPage {
  constructor(private readonly page: Page) {}
  get createNewSubmission(): Locator {
    return this.page.getByRole('button', { name: /create new submission/i })
      .or(this.page.getByRole('link', { name: /create new submission/i }));
  }
  get refugeeIntakeChoice(): Locator {
    return this.page.getByRole('button', { name: /^refugee intake$/i })
      .or(this.page.getByRole('link', { name: /^refugee intake$/i }));
  }
  async open(baseUrl = process.env.REGISTRY_UI_URL ?? 'http://127.0.0.1:3150'): Promise<void> {
    await this.page.goto(new URL('/en/tasks/intake-form', baseUrl).toString(), { waitUntil: 'domcontentloaded', timeout: 45_000 });
    if (!this.page.url().includes(':8280')) {
      await waitForAppShell(this.page, 30_000);
    }
  }
  async startNewRefugeeIntake(): Promise<void> {
    await expect(this.createNewSubmission).toBeVisible({ timeout: 20_000 });
    await expect(this.createNewSubmission).toBeEnabled();
    await this.createNewSubmission.click();
    await expect(this.refugeeIntakeChoice).toBeVisible({ timeout: 20_000 });
    await expect(this.refugeeIntakeChoice).toBeEnabled();
    await this.refugeeIntakeChoice.click();
    await expect(this.page).toHaveURL(/intake-form\/refugee\/new/i, { timeout: 30_000 });
  }
}
