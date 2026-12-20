import fs from 'node:fs';
import path from 'node:path';
import { test } from '@playwright/test';

const OUT_DIR = path.resolve(process.cwd(), 'docs', 'reports', 'website-redesign', 'screenshots');

test.describe('Website redesign screenshot capture', () => {
  test('captures / and /home at 390px and 1366px in dark and light themes', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Reference screenshots captured in Chromium.');
    fs.mkdirSync(OUT_DIR, { recursive: true });

    const viewports = [
      { label: '390', width: 390, height: 844 },
      { label: '1366', width: 1366, height: 900 },
    ] as const;

    for (const theme of ['dark', 'light'] as const) {
      await page.goto('/settings');
      await page.getByRole('button', { name: theme === 'dark' ? 'Dark' : 'Light' }).click();
      await page.waitForTimeout(250);

      for (const route of [
        { name: 'landing', path: '/' },
        { name: 'home', path: '/home' },
      ] as const) {
        for (const vp of viewports) {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await page.goto(route.path);
          await page.waitForTimeout(250);
          await page.screenshot({
            path: path.join(OUT_DIR, `${route.name}-${vp.label}-${theme}.png`),
            fullPage: true,
          });
        }
      }
    }
  });
});
