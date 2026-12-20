import { useState } from 'react';
import { CheckCircle2, Moon, RefreshCw, Sun, Trash2, AlertCircle } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog.js';
import { useAppStore } from '../stores/useAppStore.js';

export function SettingsPage() {
  const profile = useAppStore((s) => s.profile);
  const cacheReport = useAppStore((s) => s.cacheReport);

  const updateTheme = useAppStore((s) => s.updateTheme);
  const toggleSetting = useAppStore((s) => s.toggleSetting);
  const resetAllLocalData = useAppStore((s) => s.resetAllLocalData);
  const verifyOfflineCache = useAppStore((s) => s.verifyOfflineCache);

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--pc-text-muted)' }}>
          Preferences are saved locally on this device.
        </p>
      </div>

      {/* Appearance */}
      <section className="pc-card p-5 space-y-3" aria-labelledby="appearance-heading">
        <h2 id="appearance-heading" className="text-base font-bold">
          Appearance
        </h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={profile.theme === 'dark'}
            onClick={() => void updateTheme('dark')}
            className="pc-touch-target inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold cursor-pointer"
            style={{
              backgroundColor:
                profile.theme === 'dark' ? 'var(--pc-accent-soft)' : 'var(--pc-bg)',
              borderColor: profile.theme === 'dark' ? 'var(--pc-accent)' : 'var(--pc-border)',
              color: 'var(--pc-text)',
            }}
          >
            <Moon className="h-4 w-4" aria-hidden="true" />
            Dark
          </button>
          <button
            type="button"
            aria-pressed={profile.theme === 'light'}
            onClick={() => void updateTheme('light')}
            className="pc-touch-target inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold cursor-pointer"
            style={{
              backgroundColor:
                profile.theme === 'light' ? 'var(--pc-accent-soft)' : 'var(--pc-bg)',
              borderColor: profile.theme === 'light' ? 'var(--pc-accent)' : 'var(--pc-border)',
              color: 'var(--pc-text)',
            }}
          >
            <Sun className="h-4 w-4" aria-hidden="true" />
            Light
          </button>
        </div>
      </section>

      {/* Audio */}
      <section className="pc-card p-5 space-y-3" aria-labelledby="audio-heading">
        <h2 id="audio-heading" className="text-base font-bold">
          Audio & feedback
        </h2>
        <div className="space-y-2.5">
          {(
            [
              {
                key: 'musicEnabled',
                label: 'Background music',
                desc: 'Play ambient audio where supported.',
              },
              {
                key: 'effectsEnabled',
                label: 'Sound effects',
                desc: 'Play dice, card and turn sound cues.',
              },
              {
                key: 'vibrationEnabled',
                label: 'Vibration',
                desc: 'Gentle haptic feedback on supported mobile devices.',
              },
            ] as const
          ).map((item) => {
            const checked = profile[item.key];
            return (
              <div
                key={item.key}
                className="pc-card-elevated flex items-center justify-between gap-4 p-3.5"
              >
                <div>
                  <p className="text-sm font-semibold">{item.label}</p>
                  <p className="text-xs" style={{ color: 'var(--pc-text-muted)' }}>
                    {item.desc}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={checked}
                  aria-label={item.label}
                  onClick={() => void toggleSetting(item.key)}
                  className="pc-touch-target shrink-0 rounded-full border px-3.5 text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: checked ? 'var(--pc-accent-bg)' : 'var(--pc-bg)',
                    borderColor: checked ? 'var(--pc-accent-bg)' : 'var(--pc-border)',
                    color: checked ? 'var(--pc-accent-text)' : 'var(--pc-text)',
                  }}
                >
                  {checked ? 'On' : 'Off'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Accessibility */}
      <section className="pc-card p-5 space-y-3" aria-labelledby="a11y-heading">
        <h2 id="a11y-heading" className="text-base font-bold">
          Accessibility
        </h2>
        <div className="pc-card-elevated flex items-center justify-between gap-4 p-3.5">
          <div>
            <p className="text-sm font-semibold">Reduced motion</p>
            <p className="text-xs" style={{ color: 'var(--pc-text-muted)' }}>
              Minimizes transitions and animated movement alongside your device preference.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={profile.reducedMotion}
            aria-label="Reduced motion"
            onClick={() => void toggleSetting('reducedMotion')}
            className="pc-touch-target shrink-0 rounded-full border px-3.5 text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: profile.reducedMotion ? 'var(--pc-accent-bg)' : 'var(--pc-bg)',
              borderColor: profile.reducedMotion ? 'var(--pc-accent-bg)' : 'var(--pc-border)',
              color: profile.reducedMotion ? 'var(--pc-accent-text)' : 'var(--pc-text)',
            }}
          >
            {profile.reducedMotion ? 'On' : 'Off'}
          </button>
        </div>
      </section>

      {/* Storage */}
      <section className="pc-card p-5 space-y-4" aria-labelledby="storage-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="storage-heading" className="flex items-center gap-2 text-base font-bold">
            {cacheReport.status === 'ready' ? (
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            )}
            Storage & offline readiness
          </h2>
          <button
            type="button"
            className="pc-btn-secondary text-sm"
            onClick={() => void verifyOfflineCache()}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Re-check cache
          </button>
        </div>

        <p className="text-sm" data-testid="cache-report-message" style={{ color: 'var(--pc-text-muted)' }}>
          {cacheReport.message}
        </p>

        <div className="border-t pt-4" style={{ borderColor: 'var(--pc-border)' }}>
          <button
            type="button"
            className="pc-btn-secondary text-sm"
            onClick={() => setConfirmResetOpen(true)}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Clear local data
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Clear all local data?"
        description="This removes your guest nickname, symbol avatar, theme, audio settings and any saved local matches from this browser. Cancel leaves everything untouched."
        confirmLabel="Yes, clear data"
        cancelLabel="Cancel"
        onConfirm={() => {
          setConfirmResetOpen(false);
          void resetAllLocalData();
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}
