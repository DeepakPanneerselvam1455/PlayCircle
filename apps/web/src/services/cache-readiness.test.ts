import { afterEach, describe, expect, it, vi } from 'vitest';
import { REQUIRED_SHELL_PATHS, checkOfflineCacheReadiness } from './cache-readiness.js';

function stubBrowserCache(options: {
  swActive: boolean;
  paths: string[];
  throwOnOpen?: boolean;
}) {
  vi.stubGlobal('window', {
    caches: {
      keys: vi.fn().mockResolvedValue(['workbox-precache-v2']),
      open: vi.fn().mockImplementation(() => {
        if (options.throwOnOpen) {
          return Promise.reject(new Error('Cache blocked'));
        }
        return Promise.resolve({
          keys: vi
            .fn()
            .mockResolvedValue(
              options.paths.map((p) => ({ url: `http://127.0.0.1:4173/${p}` })),
            ),
        });
      }),
    },
  });
  vi.stubGlobal('caches', (globalThis as unknown as { window: { caches: unknown } }).window.caches);
  vi.stubGlobal('navigator', {
    serviceWorker: {
      getRegistration: vi
        .fn()
        .mockResolvedValue(options.swActive ? { active: { state: 'activated' } } : undefined),
    },
  });
}

describe('checkOfflineCacheReadiness', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reports unsupported when browser lacks caches or serviceWorker APIs', async () => {
    vi.stubGlobal('window', {});
    vi.stubGlobal('navigator', {});
    const report = await checkOfflineCacheReadiness();
    expect(report.status).toBe('unsupported');
    expect(report.serviceWorkerActive).toBe(false);
    expect(report.missingAssets).toEqual([...REQUIRED_SHELL_PATHS]);
  });

  it('reports ready when service worker is active and all required assets are cached', async () => {
    stubBrowserCache({ swActive: true, paths: [...REQUIRED_SHELL_PATHS, 'assets/app.js'] });
    const report = await checkOfflineCacheReadiness();
    expect(report.status).toBe('ready');
    expect(report.serviceWorkerActive).toBe(true);
    expect(report.missingAssets).toHaveLength(0);
    expect(report.cachedAssetCount).toBe(REQUIRED_SHELL_PATHS.length + 1);
  });

  it('reports incomplete when required assets are missing', async () => {
    stubBrowserCache({ swActive: true, paths: ['index.html', 'favicon.svg'] });
    const report = await checkOfflineCacheReadiness();
    expect(report.status).toBe('incomplete');
    expect(report.missingAssets).toContain('manifest.webmanifest');
    expect(report.missingAssets).toContain('icon-512.png');
  });

  it('reports incomplete when cache has no entries and service worker is inactive', async () => {
    stubBrowserCache({ swActive: false, paths: [] });
    const report = await checkOfflineCacheReadiness();
    expect(report.status).toBe('incomplete');
    expect(report.serviceWorkerActive).toBe(false);
    expect(report.cachedAssetCount).toBe(0);
  });

  it('reports incomplete when cached files exist but service worker is not active', async () => {
    stubBrowserCache({ swActive: false, paths: [...REQUIRED_SHELL_PATHS] });
    const report = await checkOfflineCacheReadiness();
    expect(report.status).toBe('incomplete');
    expect(report.message).toContain('not active');
  });

  it('reports error when Cache Storage throws', async () => {
    stubBrowserCache({ swActive: true, paths: [], throwOnOpen: true });
    const report = await checkOfflineCacheReadiness();
    expect(report.status).toBe('error');
    expect(report.message).toContain('Cache blocked');
  });
});
