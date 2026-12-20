import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const VIEWPORT_WIDTHS = [320, 360, 390, 412, 768, 1024, 1440, 1920] as const;

test.describe('PlayCircle responsive layout, seats, rooms & WCAG 2.2 AA', () => {
  test('renders / and /home without horizontal overflow across all 8 widths', async ({ page }) => {
    for (const route of ['/', '/home']) {
      await page.goto(route);
      for (const width of VIEWPORT_WIDTHS) {
        await page.setViewportSize({ width, height: 800 });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        );
        expect(overflow, `Overflow on ${route} at ${width}px`).toBe(false);
      }
    }
  });

  test('passes automated axe-core WCAG 2.2 AA checks across key routes in both themes', async ({
    page,
  }) => {
    for (const route of ['/', '/home', '/play-offline', '/rooms', '/rooms/create', '/rooms/join', '/rooms/lan', '/rules', '/settings']) {
      await page.goto(route);
      await expect(page.locator('main')).toBeVisible();

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();

      const serious = results.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );
      expect(
        serious,
        `WCAG violations on ${route} (dark): ${JSON.stringify(serious.map((v) => v.id))}`,
      ).toEqual([]);
    }

    await page.goto('/settings');
    await page.getByRole('button', { name: 'Light' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.waitForTimeout(300);

    for (const route of ['/', '/home', '/settings']) {
      await page.goto(route);
      await expect(page.locator('main')).toBeVisible();
      await page.waitForTimeout(200);

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();

      const serious = results.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );
      expect(
        serious,
        `WCAG violations on ${route} (light): ${JSON.stringify(serious.map((v) => v.id))}`,
      ).toEqual([]);
    }
  });

  test('supports seat config (1H+3B Ludo, Chess fixed 2, Truth or Dare humans only) and deep links', async ({
    page,
  }) => {
    // Deep link /rooms?code=X7KM92 preserves code into /rooms/join
    await page.goto('/rooms?code=x7km92');
    await expect(page).toHaveURL(/\/rooms\/join\?code=x7km92/i);
    await expect(page.getByLabel(/Six-character room code/i)).toHaveValue('X7KM92');

    // Truth or Dare has zero Computer/Bot button
    await page.goto('/play-offline?game=truth-or-dare');
    await expect(page.getByRole('button', { name: /Seat 1 Computer/i })).toHaveCount(0);

    // Chess is fixed at 2 seats
    await page.goto('/play-offline?game=chess');
    await expect(page.getByText('Fixed 2 seats')).toBeVisible();

    // Ludo supports 1 human + 3 computers
    await page.goto('/play-offline?game=ludo');
    await page.getByLabel('Number of seats').selectOption('4');
    await page.getByRole('button', { name: 'Seat 2 Computer' }).click();
    await page.getByRole('button', { name: 'Seat 3 Computer' }).click();
    await page.getByRole('button', { name: 'Seat 4 Computer' }).click();
    await page.getByRole('button', { name: 'Start match' }).click();
    await expect(page.getByRole('heading', { name: 'Ludo' })).toBeVisible();
  });
});
