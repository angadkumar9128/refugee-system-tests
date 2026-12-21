import { expect, type APIRequestContext, type Locator, type Page } from '@playwright/test';

export async function waitForVisible(locator: Locator, timeout = 20_000): Promise<void> {
  await expect(locator).toBeVisible({ timeout });
}
export async function waitForEnabled(locator: Locator, timeout = 20_000): Promise<void> {
  await expect(locator).toBeEnabled({ timeout });
}
export async function waitForAppShell(page: Page, timeout = 30_000): Promise<void> {
  await page.locator('body').waitFor({ state: 'visible', timeout });
  await page.waitForLoadState('domcontentloaded', { timeout }).catch(() => undefined);
  await expect.poll(
    () => page.locator('body').evaluate(element => (element.textContent ?? '').trim().length),
    { timeout, intervals: [250, 500, 1_000, 2_000], message: 'Application shell should render visible content' },
  ).toBeGreaterThan(0);
}
// Only retry safe GET probes. Never automatically retry a business write.
export async function getWithTransientRetry(request: APIRequestContext, url: string, options: { attempts?: number; timeoutMs?: number } = {}) {
  const attempts = options.attempts ?? 4;
  const timeoutMs = options.timeoutMs ?? 15_000;
  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await request.get(url, { timeout: timeoutMs });
      if (![429, 502, 503, 504].includes(response.status()) || attempt === attempts) return response;
      lastError = new Error(`Transient HTTP ${response.status()} for ${url}`);
    } catch (error) { lastError = error; if (attempt === attempts) throw error; }
    await new Promise(resolve => setTimeout(resolve, Math.min(250 * (2 ** (attempt - 1)), 2_000)));
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}
export async function waitForUrl(page: Page, matcher: RegExp, timeout = 30_000): Promise<void> {
  await page.waitForURL(matcher, { waitUntil: 'domcontentloaded', timeout });
}
export async function clickAndWaitForPopup(page: Page, click: () => Promise<void>, timeout = 20_000): Promise<Page> {
  const popupPromise = page.waitForEvent('popup', { timeout });
  await click();
  const popup = await popupPromise;
  await popup.waitForLoadState('domcontentloaded', { timeout }).catch(() => undefined);
  return popup;
}
