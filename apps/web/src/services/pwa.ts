import { registerSW } from 'virtual:pwa-register';

export interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface PwaRegistrationHandlers {
  onNeedRefresh: (applyUpdate: () => Promise<void>) => void;
  onOfflineReady: () => void;
  onRegistered?: () => void;
}

export function initServiceWorker(handlers: PwaRegistrationHandlers): () => void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return () => {};
  }

  let disposed = false;

  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      if (!disposed) {
        handlers.onNeedRefresh(async () => {
          await updateSW(true);
        });
      }
    },
    onOfflineReady() {
      if (!disposed) {
        handlers.onOfflineReady();
      }
    },
    onRegisteredSW() {
      if (!disposed) {
        handlers.onRegistered?.();
      }
    },
  });

  return () => {
    disposed = true;
  };
}
