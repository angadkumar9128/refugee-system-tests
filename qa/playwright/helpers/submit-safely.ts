import { expect, type Locator, type Page } from '@playwright/test';

// Submit/approve/reject is intentionally single-shot. If confirmation is missing,
// reconcile the submission ID/status before deciding whether another action is safe.
export async function clickOnceAndConfirm(page: Page, action: Locator, confirmation: Locator, options: { timeout?: number; confirmationTimeout?: number } = {}): Promise<void> {
  const timeout = options.timeout ?? 20_000;
  await expect(action).toBeVisible({ timeout });
  await expect(action).toBeEnabled({ timeout });
  await action.click({ timeout });
  await expect(confirmation).toBeVisible({ timeout: options.confirmationTimeout ?? 30_000 });
}
