import { expect, test } from '@playwright/test';

test.describe('PlayCircle V0.1 performance baseline', () => {
  test('measures cold load, cached load, offline load, and external request count', async ({
    page,
    context,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Baseline timing run recorded in Chromium.');

    const coldRequests: string[] = [];
    page.on('request', (req) => coldRequests.push(req.url()));

    const coldStart = Date.now();
    await page.goto('/home', { waitUntil: 'load' });
    const coldMs = Date.now() - coldStart;

    const externalCold = coldRequests.filter(
      (u) => u.startsWith('http') && !u.startsWith('http://127.0.0.1:4173'),
    );
    expect(externalCold, 'V0.1 must make zero external network requests').toEqual([]);

    await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.ready;
      }
    });

    // Cached online reload
    const warmStart = Date.now();
    await page.reload({ waitUntil: 'load' });
    const warmMs = Date.now() - warmStart;
    await expect(page.getByTestId('offline-readiness-badge')).toHaveText('Offline Ready', {
      timeout: 15_000,
    });

    // Offline reload
    await context.setOffline(true);
    const offlineStart = Date.now();
    await page.reload({ waitUntil: 'load' });
    const offlineMs = Date.now() - offlineStart;
    await expect(page.getByTestId('connection-status')).toHaveText('Offline');
    await context.setOffline(false);

    // Emit machine-readable measurement line for V0.1 performance report
    console.log(
      `PERF_METRICS ${JSON.stringify({
        browserName,
        coldLoadMs: coldMs,
        warmReloadMs: warmMs,
        offlineReloadMs: offlineMs,
        coldRequestCount: coldRequests.length,
        externalRequestCount: externalCold.length,
      })}`,
    );

    expect(coldMs).toBeLessThan(4000);
    expect(offlineMs).toBeLessThan(3000);
  });
});
