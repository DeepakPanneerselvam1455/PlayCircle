import { expect, test } from '@playwright/test';

test.describe('PlayCircle offline shell & redesign journeys', () => {
  test('navigates / -> /home, edits profile dialog, verifies cache readiness, and reloads offline', async ({
    page,
    context,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Game night, wherever your friends are/i })).toBeVisible();

    // Start playing requires zero profile setup
    await page.getByRole('link', { name: 'Start playing' }).click();
    await expect(page).toHaveURL(/\/home$/);
    await expect(page.getByRole('heading', { name: 'Choose how to play' })).toBeVisible();

    await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.ready;
      }
    });

    await page.reload();
    await expect(page.getByTestId('offline-readiness-badge')).toHaveText('Offline Ready', {
      timeout: 15_000,
    });

    // Open ProfileDialog, test Cancel discards draft
    const profileBtn = page.getByRole('button', { name: /Edit guest profile/i });
    await profileBtn.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByLabel('Nickname').fill('TempName');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(profileBtn).toBeFocused();
    await expect(page.getByRole('heading', { name: 'Choose how to play' })).toBeVisible();

    // Save real nickname
    await profileBtn.click();
    await page.getByLabel('Nickname').fill('Alex');
    await page.getByRole('button', { name: 'Save profile' }).click();
    await expect(page.getByRole('heading', { name: 'Ready to play, Alex?' })).toBeVisible();

    // Switch to Light theme in Settings
    await page
      .getByRole('navigation', { name: 'Primary navigation' })
      .getByRole('link', { name: 'Settings' })
      .click();
    await page.getByRole('button', { name: 'Light' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    // Go offline and reload directly on /settings
    await context.setOffline(true);
    await page.reload();

    await expect(page.getByTestId('connection-status')).toHaveText('Offline');
    await expect(page.getByTestId('offline-readiness-badge')).toHaveText('Offline Ready');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    // Direct navigation offline to /rules and /home
    await page.goto('/rules');
    await expect(page.getByRole('heading', { name: 'Game Rules' })).toBeVisible();

    await page.goto('/home');
    await expect(page.getByRole('heading', { name: 'Ready to play, Alex?' })).toBeVisible();

    await context.setOffline(false);
  });

  test('detects missing cached assets honestly during cache readiness re-check', async ({
    page,
  }) => {
    await page.goto('/settings');
    await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.ready;
      }
    });
    await page.reload();
    await expect(page.getByTestId('offline-readiness-badge')).toHaveText('Offline Ready', {
      timeout: 15_000,
    });

    const removed = await page.evaluate(async () => {
      const names = await caches.keys();
      for (const name of names) {
        const cache = await caches.open(name);
        const keys = await cache.keys();
        for (const req of keys) {
          if (req.url.includes('icon-512.png')) {
            return cache.delete(req);
          }
        }
      }
      return false;
    });
    expect(removed).toBe(true);

    await page.getByRole('button', { name: 'Re-check cache' }).click();
    await expect(page.getByTestId('offline-readiness-badge')).toHaveText('Cache Pending');
    await expect(page.getByTestId('cache-report-message')).toContainText('incomplete');
  });
});
