import { Component, useEffect, type ErrorInfo, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/AppShell.js';
import { HomePage } from '../pages/HomePage.js';
import { LandingPage } from '../pages/LandingPage.js';
import { PlayOfflinePage } from '../pages/PlayOfflinePage.js';
import { PreviewPage } from '../pages/PreviewPage.js';
import { RoomPage } from '../pages/RoomPage.js';
import { RoomsHubPage } from '../pages/RoomsHubPage.js';
import { RulesPage } from '../pages/RulesPage.js';
import { SettingsPage } from '../pages/SettingsPage.js';
import { initServiceWorker, type InstallPromptEvent } from '../services/pwa.js';
import { useAppStore } from '../stores/useAppStore.js';

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('PlayCircle UI boundary caught an error:', error.message, info.componentStack);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <main className="mx-auto max-w-xl p-6">
          <div className="pc-card p-6 space-y-3">
            <h1 className="text-xl font-bold">Something went wrong</h1>
            <p className="text-sm" style={{ color: 'var(--pc-text-muted)' }}>
              PlayCircle encountered an unexpected error. Your committed local saves remain in
              browser storage.
            </p>
            <button
              type="button"
              className="pc-btn-primary"
              onClick={() => window.location.reload()}
            >
              Reload app
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}

export function App() {
  const initialize = useAppStore((s) => s.initialize);
  const setConnection = useAppStore((s) => s.setConnection);
  const verifyOfflineCache = useAppStore((s) => s.verifyOfflineCache);
  const setInstallPrompt = useAppStore((s) => s.setInstallPrompt);
  const setUpdateAvailable = useAppStore((s) => s.setUpdateAvailable);

  useEffect(() => {
    void initialize();

    const handleOnline = () => setConnection('online');
    const handleOffline = () => setConnection('offline');
    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setInstallPrompt(null);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    const disposeSw = initServiceWorker({
      onOfflineReady: () => {
        void verifyOfflineCache();
      },
      onRegistered: () => {
        window.setTimeout(() => {
          void verifyOfflineCache();
        }, 400);
      },
      onNeedRefresh: (applyUpdate) => {
        setUpdateAvailable(applyUpdate);
      },
    });

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
      disposeSw();
    };
  }, [initialize, setConnection, verifyOfflineCache, setInstallPrompt, setUpdateAvailable]);

  return (
    <AppErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route
            path="*"
            element={
              <AppShell>
                <Routes>
                  <Route path="/home" element={<HomePage />} />
                  <Route path="/play-offline" element={<PlayOfflinePage />} />
                  <Route path="/rooms" element={<RoomsHubPage />} />
                  <Route path="/rooms/create" element={<RoomPage mode="create" />} />
                  <Route path="/rooms/join" element={<RoomPage mode="join" />} />
                  <Route path="/rooms/lan" element={<RoomPage mode="lan" />} />
                  <Route path="/rules" element={<RulesPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="/preview/:area" element={<PreviewPage />} />
                  <Route path="*" element={<Navigate to="/home" replace />} />
                </Routes>
              </AppShell>
            }
          />
        </Routes>
      </BrowserRouter>
    </AppErrorBoundary>
  );
}
