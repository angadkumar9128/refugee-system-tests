import { test } from '@playwright/test';

test('trace Registry Staff UI redirects and browser errors', async ({ page }) => {
  const navigations: string[] = [];
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];
  await page.on('framenavigated', frame => { if (frame === page.mainFrame()) navigations.push(frame.url()); });
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('requestfailed', request => failedRequests.push(`${request.url()} :: ${request.failure()?.errorText}`));
  const response = await page.goto('http://127.0.0.1:3150/en', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(5000);
  console.log('REGISTRY_UI_FIRST_RESPONSE', response?.status(), response?.url());
  console.log('REGISTRY_UI_FINAL_URL', page.url());
  console.log('REGISTRY_UI_NAVIGATIONS', JSON.stringify(navigations));
  console.log('REGISTRY_UI_CONSOLE_ERRORS', JSON.stringify(consoleErrors));
  console.log('REGISTRY_UI_PAGE_ERRORS', JSON.stringify(pageErrors));
  console.log('REGISTRY_UI_FAILED_REQUESTS', JSON.stringify(failedRequests));
  await page.screenshot({ path: '../../qa/artifacts/registry-staff-ui-diagnostic.png', fullPage: true });
});
