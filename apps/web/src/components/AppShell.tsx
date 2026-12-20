import { useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Gamepad2,
  Home,
  RefreshCw,
  Settings,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AvatarGlyph } from './AvatarGlyph.js';
import { BrandMark } from './BrandMark.js';
import { ProfileDialog } from './ProfileDialog.js';
import { SaveWarningBanner } from './SaveWarningBanner.js';
import { useAppStore } from '../stores/useAppStore.js';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const profile = useAppStore((s) => s.profile);
  const connection = useAppStore((s) => s.connection);
  const cacheReport = useAppStore((s) => s.cacheReport);
  const announcement = useAppStore((s) => s.announcement);
  const updateAvailable = useAppStore((s) => s.updateAvailable);
  const applyUpdate = useAppStore((s) => s.applyUpdate);

  const [profileOpen, setProfileOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    [
      'pc-touch-target inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs sm:text-sm font-semibold transition-colors no-underline',
      isActive ? 'border' : 'border border-transparent',
    ].join(' ');

  return (
    <div className="flex min-h-screen flex-col pb-20 sm:pb-0">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header
        className="sticky top-0 z-30 border-b backdrop-blur"
        style={{ backgroundColor: 'var(--pc-surface)', borderColor: 'var(--pc-border)' }}
      >
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <div className="flex items-center gap-3">
            <Link
              to="/home"
              className="pc-touch-target inline-flex items-center gap-2 rounded-xl pr-1 no-underline"
              style={{ color: 'var(--pc-text)' }}
            >
              <BrandMark size={34} />
              <span className="text-base font-extrabold tracking-tight">PlayCircle</span>
            </Link>
            <Link
              to="/"
              className="hidden sm:inline-flex text-xs font-semibold underline px-1"
              style={{ color: 'var(--pc-text-muted)' }}
            >
              About PlayCircle
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span
              data-testid="connection-status"
              className="inline-flex min-h-[30px] items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold"
              style={{
                backgroundColor:
                  connection === 'online' ? 'var(--pc-success-bg)' : 'var(--pc-warning-bg)',
                color: 'var(--pc-text)',
                border: `1px solid ${connection === 'online' ? 'var(--pc-success)' : 'var(--pc-warning)'}`,
              }}
            >
              {connection === 'online' ? (
                <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{connection === 'online' ? 'Online' : 'Offline'}</span>
            </span>

            <span
              data-testid="offline-readiness-badge"
              className="inline-flex min-h-[30px] items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold"
              style={{
                backgroundColor:
                  cacheReport.status === 'ready'
                    ? 'var(--pc-success-bg)'
                    : cacheReport.status === 'checking'
                      ? 'var(--pc-accent-soft)'
                      : 'var(--pc-warning-bg)',
                color: 'var(--pc-text)',
                border: `1px solid ${
                  cacheReport.status === 'ready'
                    ? 'var(--pc-success)'
                    : cacheReport.status === 'checking'
                      ? 'var(--pc-accent)'
                      : 'var(--pc-warning)'
                }`,
              }}
            >
              {cacheReport.status === 'ready' ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {cacheReport.status === 'ready'
                  ? 'Offline Ready'
                  : cacheReport.status === 'checking'
                    ? 'Checking Cache'
                    : 'Cache Pending'}
              </span>
            </span>

            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              aria-label={`Edit guest profile (${profile.nickname})`}
              className="pc-touch-target inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--pc-bg)',
                borderColor: 'var(--pc-border)',
                color: 'var(--pc-text)',
              }}
            >
              <AvatarGlyph avatar={profile.avatar} size="sm" />
              <span className="max-w-[96px] truncate hidden sm:inline">{profile.nickname}</span>
            </button>
          </div>
        </div>

        {/* Desktop primary nav */}
        <nav
          aria-label="Primary navigation"
          className="mx-auto hidden sm:block w-full max-w-5xl px-4 pb-2"
        >
          <ul className="flex flex-wrap gap-1.5 list-none p-0 m-0">
            {[
              { to: '/home', label: 'Home', Icon: Home },
              { to: '/play-offline', label: 'Play', Icon: Gamepad2 },
              { to: '/rooms', label: 'Rooms', Icon: Users },
              { to: '/rules', label: 'Rules', Icon: BookOpen },
              { to: '/settings', label: 'Settings', Icon: Settings },
            ].map(({ to, label, Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className={navLinkClass}
                  style={({ isActive }) => ({
                    backgroundColor: isActive ? 'var(--pc-accent-soft)' : 'transparent',
                    borderColor: isActive ? 'var(--pc-accent)' : 'transparent',
                    color: 'var(--pc-text)',
                  })}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      {updateAvailable && applyUpdate ? (
        <div role="status" className="mx-auto mt-4 w-full max-w-5xl px-4">
          <div
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3"
            style={{
              backgroundColor: 'var(--pc-accent-soft)',
              border: '1px solid var(--pc-accent)',
            }}
          >
            <span className="text-sm font-medium">
              A newer version of PlayCircle is saved. Reload between matches to apply.
            </span>
            <button type="button" className="pc-btn-primary text-sm" onClick={() => void applyUpdate()}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Reload to update
            </button>
          </div>
        </div>
      ) : null}

      <main id="main-content" className="mx-auto w-full max-w-5xl flex-1 px-4 py-5">
        <SaveWarningBanner />
        {children}
      </main>

      <footer
        className="border-t px-4 py-4 text-center text-xs"
        style={{ borderColor: 'var(--pc-border)', color: 'var(--pc-text-muted)' }}
      >
        PlayCircle · Private guest games ·{' '}
        <Link to="/" className="underline" style={{ color: 'var(--pc-text)' }}>
          About PlayCircle
        </Link>
      </footer>

      {/* Mobile one-hand bottom nav */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 border-t sm:hidden"
        style={{
          backgroundColor: 'var(--pc-surface)',
          borderColor: 'var(--pc-border)',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
      >
        <ul className="grid grid-cols-5 list-none p-1 m-0">
          {[
            { to: '/home', label: 'Home', Icon: Home },
            { to: '/play-offline', label: 'Play', Icon: Gamepad2 },
            { to: '/rooms', label: 'Rooms', Icon: Users },
            { to: '/rules', label: 'Rules', Icon: BookOpen },
            { to: '/settings', label: 'Settings', Icon: Settings },
          ].map(({ to, label, Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                className="pc-touch-target flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11px] font-semibold no-underline"
                style={({ isActive }) => ({
                  backgroundColor: isActive ? 'var(--pc-accent-soft)' : 'transparent',
                  color: 'var(--pc-text)',
                })}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <ProfileDialog open={profileOpen} onClose={() => setProfileOpen(false)} />

      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>
    </div>
  );
}
