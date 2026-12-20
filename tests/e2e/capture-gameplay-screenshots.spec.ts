import fs from 'node:fs';
import path from 'node:path';
import { test } from '@playwright/test';

const OUT_DIR = path.resolve(process.cwd(), 'docs', 'reports', 'gameplay-redesign', 'screenshots');

const GAMES = [
  { id: 'cards-classic', file: '01-classic-cards', seats: 4, revealHand: true },
  { id: 'cards-extreme', file: '02-extreme-cards', seats: 4, revealHand: true },
  { id: 'ludo', file: '03-ludo', seats: 4, revealHand: false },
  { id: 'chess', file: '04-chess', seats: 2, revealHand: false },
  { id: 'snakes-and-ladders', file: '05-snakes-and-ladders', seats: 4, revealHand: false },
  { id: 'truth-or-dare', file: '06-truth-or-dare', seats: 4, revealHand: false },
] as const;

test.describe('Gameplay redesign screenshot capture', () => {
  test('captures all 6 live game scenes at 1440x900 and 390x844', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Gameplay screenshots captured in Chromium.');
    fs.mkdirSync(OUT_DIR, { recursive: true });

    for (const game of GAMES) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(`/play-offline?game=${game.id}`);
      if (game.id !== 'chess') {
        await page.getByLabel('Number of seats').selectOption(String(game.seats));
      }
      await page.getByRole('button', { name: 'Start match' }).click();
      await page.waitForTimeout(300);

      if (game.revealHand) {
        const revealBtn = page.getByRole('button', { name: /Reveal hand/i }).first();
        if (await revealBtn.isVisible().catch(() => false)) {
          await revealBtn.click();
          await page.waitForTimeout(200);
        }
      }

      if (game.id === 'snakes-and-ladders' || game.id === 'ludo') {
        await page.getByRole('button', { name: /Roll dice/i }).click();
        await page.waitForTimeout(200);
      }

      await page.screenshot({
        path: path.join(OUT_DIR, `${game.file}-1440x900.png`),
        fullPage: false,
      });

      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(250);
      await page.screenshot({
        path: path.join(OUT_DIR, `${game.file}-390x844.png`),
        fullPage: false,
      });
    }
  });
});
