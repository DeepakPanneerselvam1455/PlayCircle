import { AlertTriangle, RefreshCw, X } from 'lucide-react';
import { useAppStore } from '../stores/useAppStore.js';

function formatSavedTime(timestamp: number | null): string {
  if (!timestamp) return 'No committed save yet';
  try {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return 'Unknown time';
  }
}

export function SaveWarningBanner() {
  const saveWarning = useAppStore((s) => s.saveWarning);
  const retryLastFailedSave = useAppStore((s) => s.retryLastFailedSave);
  const dismissSaveWarning = useAppStore((s) => s.dismissSaveWarning);

  if (!saveWarning) return null;

  return (
    <div
      role="alert"
      data-testid="save-warning-banner"
      className="mb-4 rounded-xl p-4"
      style={{
        backgroundColor: 'var(--pc-danger-bg)',
        border: '1px solid var(--pc-danger)',
        color: 'var(--pc-text)',
      }}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Save did not complete</p>
          <p className="mt-1 text-sm">{saveWarning.message}</p>
          <p className="mt-1 text-xs" style={{ color: 'var(--pc-text-muted)' }}>
            Last saved: {formatSavedTime(saveWarning.lastSavedAt)}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {saveWarning.retryKind ? (
              <button
                type="button"
                className="pc-btn-primary text-sm"
                onClick={() => void retryLastFailedSave()}
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Retry save
              </button>
            ) : null}
            <button
              type="button"
              className="pc-btn-secondary text-sm"
              onClick={dismissSaveWarning}
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Continue unsaved
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
