import { test, expect } from '../../fixtures/base-test';
import { waitForAppShell } from '../../helpers/waits';

const hub = process.env.STAFF_PORTAL_URL ?? 'http://127.0.0.1:5173';
const expectedTiles = ['Intake Form', 'Registry', 'PBMS', 'G2P Bridge', 'Registry Dashboard', 'Beneficiary Dashboard'];

test.describe('Staff Portal Hub', () => {
  test('HUB-001 portal shell loads and displays the application launcher', async ({ page, qa }) => {
    await qa.step('Open Staff Portal Hub', async () => {
      const response = await page.goto(hub, { waitUntil: 'domcontentloaded', timeout: 45_000 });
      expect(response?.status()).toBe(200);
      await waitForAppShell(page);
    });
    await qa.step('Verify all configured application tiles are visible', async () => {
      for (const title of expectedTiles) {
        await expect(page.getByText(title, { exact: true }).first(), `Tile: ${title}`).toBeVisible({ timeout: 20_000 });
      }
    });
  });

  test('HUB-002 application tiles expose safe, configured destinations', async ({ page }) => {
    await page.goto(hub, { waitUntil: 'domcontentloaded' });
    await waitForAppShell(page);
    const destinations = await page.locator('a[href]').evaluateAll(nodes => nodes.map(node => (node as HTMLAnchorElement).href));
    expect(destinations.length).toBeGreaterThanOrEqual(6);
    for (const destination of destinations) {
      expect(destination).toMatch(/^https?:\/\//);
      expect(destination).not.toMatch(/javascript:/i);
    }
  });
});
