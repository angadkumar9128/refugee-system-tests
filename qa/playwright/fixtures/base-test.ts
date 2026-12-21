import { test as base, expect, type Page, type TestInfo } from '@playwright/test';

export type QaDiagnostics = { events: string[]; step<T>(title: string, action: () => Promise<T>): Promise<T> };
type QaFixtures = { qa: QaDiagnostics };

function instrumentPage(page: Page, events: string[], seen: WeakSet<Page>): void {
  if (seen.has(page)) return;
  seen.add(page);
  page.on('console', message => { if (message.type() === 'error') events.push(`console.error: ${message.text()}`); });
  page.on('pageerror', error => events.push(`pageerror: ${error.message}`));
  page.on('requestfailed', request => {
    const failure = request.failure()?.errorText ?? 'unknown';
    if (!failure.includes('ERR_ABORTED')) events.push(`requestfailed: ${request.method()} ${request.url()} — ${failure}`);
  });
  page.on('response', response => {
    if (response.status() >= 500) events.push(`http-${response.status()}: ${response.request().method()} ${response.url()}`);
  });
  page.on('dialog', async dialog => {
    events.push(`dialog: ${dialog.type()} — ${dialog.message()}`);
    if (dialog.type() === 'alert') await dialog.accept().catch(() => undefined);
    else await dialog.dismiss().catch(() => undefined);
  });
  page.on('popup', popup => events.push(`popup: ${popup.url() || '(new window)'}`));
}

async function attachFailureEvidence(page: Page, testInfo: TestInfo, events: string[]): Promise<void> {
  if (testInfo.status === testInfo.expectedStatus) return;
  await testInfo.attach('browser-diagnostics.json', { body: Buffer.from(JSON.stringify({
    test: testInfo.title, status: testInfo.status, url: page.url(), events,
  }, null, 2)), contentType: 'application/json' });
  await page.screenshot({ fullPage: true, animations: 'disabled' })
    .then(buffer => testInfo.attach('failure-page.png', { body: buffer, contentType: 'image/png' }))
    .catch(() => undefined);
}

export const test = base.extend<QaFixtures>({
  qa: async ({ page, context }, use, testInfo) => {
    const events: string[] = [];
    const seen = new WeakSet<Page>();
    instrumentPage(page, events, seen);
    context.on('page', popup => {
      events.push(`context-page: ${popup.url() || '(new page)'}`);
      instrumentPage(popup, events, seen);
    });
    const qa: QaDiagnostics = {
      events,
      step: async <T>(title: string, action: () => Promise<T>) => {
        events.push(`STEP START: ${title}`);
        return base.step(title, async () => {
          try { const result = await action(); events.push(`STEP PASS: ${title}`); return result; }
          catch (error) { events.push(`STEP FAIL: ${title} — ${String(error)}`); throw error; }
        });
      },
    };
    await use(qa);
    await attachFailureEvidence(page, testInfo, events);
  },
});
export { expect };
