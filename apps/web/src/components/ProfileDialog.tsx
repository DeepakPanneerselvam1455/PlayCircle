import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { X } from 'lucide-react';
import { AVATAR_DEFINITIONS, type AvatarId } from '@playcircle/core';
import { AvatarGlyph } from './AvatarGlyph.js';
import { useAppStore } from '../stores/useAppStore.js';

interface ProfileDialogProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Accessible guest profile dialog:
 * - Edits are buffered locally and discarded on Cancel or Escape
 * - Focus moves into the dialog on open and returns to the opener on close
 */
export function ProfileDialog({ open, onClose }: ProfileDialogProps) {
  const profile = useAppStore((s) => s.profile);
  const updateNickname = useAppStore((s) => s.updateNickname);
  const updateAvatar = useAppStore((s) => s.updateAvatar);

  const [nicknameDraft, setNicknameDraft] = useState(profile.nickname);
  const [avatarDraft, setAvatarDraft] = useState<AvatarId>(profile.avatar);
  const [error, setError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    setNicknameDraft(profile.nickname);
    setAvatarDraft(profile.avatar);
    setError(null);
    inputRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, profile.nickname, profile.avatar, onClose]);

  if (!open) return null;

  const handleSave = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const nickResult = await updateNickname(nicknameDraft);
    if (!nickResult.ok) {
      setError(nickResult.error ?? 'Could not save nickname.');
      return;
    }
    if (avatarDraft !== profile.avatar) {
      await updateAvatar(avatarDraft);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(11, 16, 32, 0.78)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-dialog-title"
    >
      <form
        onSubmit={(e) => void handleSave(e)}
        className="pc-card w-full max-w-md p-6 shadow-2xl space-y-4"
        noValidate
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="profile-dialog-title" className="text-lg font-extrabold">
            Guest profile
          </h2>
          <button
            type="button"
            className="pc-btn-secondary px-2.5"
            aria-label="Close profile dialog"
            onClick={onClose}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="text-xs" style={{ color: 'var(--pc-text-muted)' }}>
          Saved only on this device. No account is required to play.
        </p>

        <div>
          <label htmlFor="dialog-nickname" className="block text-sm font-semibold">
            Nickname
          </label>
          <input
            ref={inputRef}
            id="dialog-nickname"
            type="text"
            maxLength={24}
            className="pc-input mt-1.5"
            value={nicknameDraft}
            onChange={(e) => {
              setNicknameDraft(e.target.value);
              if (error) setError(null);
            }}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={error ? 'dialog-nickname-error' : undefined}
          />
          {error ? (
            <p
              id="dialog-nickname-error"
              role="alert"
              className="mt-1 text-xs font-semibold"
              style={{ color: 'var(--pc-danger)' }}
            >
              {error}
            </p>
          ) : null}
        </div>

        <fieldset>
          <legend className="text-sm font-semibold">Symbol avatar</legend>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {AVATAR_DEFINITIONS.map((av) => {
              const selected = avatarDraft === av.id;
              return (
                <button
                  key={av.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setAvatarDraft(av.id)}
                  className="pc-touch-target flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-sm font-medium cursor-pointer"
                  style={{
                    backgroundColor: selected ? 'var(--pc-accent-soft)' : 'var(--pc-bg)',
                    borderColor: selected ? 'var(--pc-accent)' : 'var(--pc-border)',
                    color: 'var(--pc-text)',
                  }}
                >
                  <AvatarGlyph avatar={av.id} size="sm" />
                  <span>{av.label}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button type="button" className="pc-btn-secondary text-sm" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="pc-btn-primary text-sm">
            Save profile
          </button>
        </div>
      </form>
    </div>
  );
}
