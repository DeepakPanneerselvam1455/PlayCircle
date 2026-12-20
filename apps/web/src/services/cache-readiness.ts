import type { CacheReadinessReport } from '@playcircle/core';

export const REQUIRED_SHELL_PATHS = [
  'index.html',
  'favicon.svg',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
] as const;

export async function checkOfflineCacheReadiness(): Promise<CacheReadinessReport> {
  const checkedAt = Date.now();

  if (typeof window === 'undefined' || !('caches' in window) || !('serviceWorker' in navigator)) {
    return {
      status: 'unsupported',
      checkedAt,
      cachedAssetCount: 0,
      requiredAssetCount: REQUIRED_SHELL_PATHS.length,
      missingAssets: [...REQUIRED_SHELL_PATHS],
      serviceWorkerActive: false,
      message: 'This browser does not support Service Worker offline caching.',
    };
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration();
    const serviceWorkerActive = Boolean(registration?.active);
    const cacheNames = await caches.keys();

    const cachedPaths = new Set<string>();
    let totalCachedEntries = 0;

    for (const cacheName of cacheNames) {
      const cache = await caches.open(cacheName);
      const keys = await cache.keys();
      totalCachedEntries += keys.length;

      for (const req of keys) {
        try {
          const url = new URL(req.url);
          const normalized = url.pathname.replace(/^\/+/, '');
          if (normalized.length > 0) {
            cachedPaths.add(normalized);
          } else {
            cachedPaths.add('index.html');
          }
        } catch {
          // Ignore malformed cache keys
        }
      }
    }

    const missingAssets = REQUIRED_SHELL_PATHS.filter((asset) => {
      if (cachedPaths.has(asset)) return false;
      for (const cached of cachedPaths) {
        if (cached.endsWith(`/${asset}`) || cached === asset) {
          return false;
        }
      }
      return true;
    });

    if (serviceWorkerActive && missingAssets.length === 0 && totalCachedEntries > 0) {
      return {
        status: 'ready',
        checkedAt,
        cachedAssetCount: totalCachedEntries,
        requiredAssetCount: REQUIRED_SHELL_PATHS.length,
        missingAssets: [],
        serviceWorkerActive: true,
        message: `Offline Ready — verified ${totalCachedEntries} cached files including all core shell assets.`,
      };
    }

    if (!serviceWorkerActive && totalCachedEntries === 0) {
      return {
        status: 'incomplete',
        checkedAt,
        cachedAssetCount: 0,
        requiredAssetCount: REQUIRED_SHELL_PATHS.length,
        missingAssets: [...missingAssets],
        serviceWorkerActive: false,
        message:
          'Offline cache is not active yet. Build and serve the production preview over HTTPS or localhost to enable offline caching.',
      };
    }

    return {
      status: 'incomplete',
      checkedAt,
      cachedAssetCount: totalCachedEntries,
      requiredAssetCount: REQUIRED_SHELL_PATHS.length,
      missingAssets: [...missingAssets],
      serviceWorkerActive,
      message: serviceWorkerActive
        ? `Offline cache is incomplete (${missingAssets.length} required asset(s) missing).`
        : 'Cached files exist, but the service worker is not active yet.',
    };
  } catch (cause) {
    const detail = cause instanceof Error ? cause.message : 'Cache inspection failed.';
    return {
      status: 'error',
      checkedAt,
      cachedAssetCount: 0,
      requiredAssetCount: REQUIRED_SHELL_PATHS.length,
      missingAssets: [...REQUIRED_SHELL_PATHS],
      serviceWorkerActive: false,
      message: `Unable to verify offline cache: ${detail}`,
    };
  }
}
