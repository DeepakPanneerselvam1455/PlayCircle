import { Link } from 'react-router-dom';
import {
  BookOpen,
  Bot,
  Gamepad2,
  PlusSquare,
  RotateCcw,
  Users,
  Wifi,
} from 'lucide-react';
import { AVAILABLE_GAME_MODES, GAME_MODES } from '@playcircle/core';
import { GameArtwork } from '../components/GameArtwork.js';
import { useAppStore } from '../stores/useAppStore.js';

export function HomePage() {
  const profile = useAppStore((s) => s.profile);
  const testSave = useAppStore((s) => s.testSave);
  const cacheReport = useAppStore((s) => s.cacheReport);

  const greetingName =
    profile.nickname && profile.nickname !== 'Guest' ? profile.nickname : null;

  return (
    <div className="space-y-6">
      <section className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          {greetingName ? `Ready to play, ${greetingName}?` : 'Choose how to play'}
        </h1>
        <p className="text-sm" style={{ color: 'var(--pc-text-muted)' }}>
          {AVAILABLE_GAME_MODES.length} games available · No account needed
        </p>
      </section>

      {testSave ? (
        <section
          className="pc-card flex flex-wrap items-center justify-between gap-3 p-4"
          aria-labelledby="resume-heading"
          style={{ borderColor: 'var(--pc-accent)' }}
        >
          <div>
            <h2 id="resume-heading" className="flex items-center gap-2 text-base font-bold">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Resume {testSave.current.state.selectedMode}
            </h2>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--pc-text-muted)' }}>
              Saved on this device · Revision {testSave.current.revision}
            </p>
          </div>
          <Link
            to={`/play-offline?game=${testSave.current.state.selectedMode}`}
            className="pc-btn-primary text-sm no-underline"
          >
            Resume
          </Link>
        </section>
      ) : null}

      {/* Primary actions */}
      <section aria-labelledby="primary-actions-heading" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <h2 id="primary-actions-heading" className="sr-only">
          Play actions
        </h2>

        <Link
          to="/rooms/create"
          className="pc-card flex flex-col gap-2 p-4 no-underline transition-colors"
          style={{ color: 'var(--pc-text)' }}
        >
          <PlusSquare className="h-5 w-5" style={{ color: 'var(--pc-accent)' }} aria-hidden="true" />
          <span className="text-base font-bold">Create room</span>
          <span className="text-xs" style={{ color: 'var(--pc-text-muted)' }}>
            Host a private online or LAN room with PIN and approval options.
          </span>
        </Link>

        <Link
          to="/rooms/join"
          className="pc-card flex flex-col gap-2 p-4 no-underline transition-colors"
          style={{ color: 'var(--pc-text)' }}
        >
          <Users className="h-5 w-5" style={{ color: 'var(--pc-accent)' }} aria-hidden="true" />
          <span className="text-base font-bold">Join room</span>
          <span className="text-xs" style={{ color: 'var(--pc-text-muted)' }}>
            Enter a six-character room code or open an invitation link.
          </span>
        </Link>

        <Link
          to="/play-offline?computer=1"
          className="pc-card flex flex-col gap-2 p-4 no-underline transition-colors"
          style={{ color: 'var(--pc-text)' }}
        >
          <Bot className="h-5 w-5" style={{ color: 'var(--pc-accent)' }} aria-hidden="true" />
          <span className="text-base font-bold">Play vs computer</span>
          <span className="text-xs" style={{ color: 'var(--pc-text-muted)' }}>
            Play fair local computer opponents with no internet required.
          </span>
        </Link>

        <Link
          to="/play-offline"
          className="pc-card flex flex-col gap-2 p-4 no-underline transition-colors"
          style={{ color: 'var(--pc-text)' }}
        >
          <Gamepad2 className="h-5 w-5" style={{ color: 'var(--pc-accent)' }} aria-hidden="true" />
          <span className="text-base font-bold">Play offline</span>
          <span className="text-xs" style={{ color: 'var(--pc-text-muted)' }}>
            Share one device offline · {cacheReport.status === 'ready' ? 'App saved' : 'Cache pending'}.
          </span>
        </Link>

        <Link
          to="/rooms/lan"
          className="pc-card flex flex-col gap-2 p-4 no-underline transition-colors"
          style={{ color: 'var(--pc-text)' }}
        >
          <Wifi className="h-5 w-5" style={{ color: 'var(--pc-accent)' }} aria-hidden="true" />
          <span className="text-base font-bold">Wi-Fi play</span>
          <span className="text-xs" style={{ color: 'var(--pc-text-muted)' }}>
            Host on a laptop or join a trusted local Wi-Fi network.
          </span>
        </Link>

        <Link
          to="/rules"
          className="pc-card flex flex-col gap-2 p-4 no-underline transition-colors"
          style={{ color: 'var(--pc-text)' }}
        >
          <BookOpen className="h-5 w-5" style={{ color: 'var(--pc-accent)' }} aria-hidden="true" />
          <span className="text-base font-bold">View rules</span>
          <span className="text-xs" style={{ color: 'var(--pc-text-muted)' }}>
            Quick guides for every game mode, controls and privacy.
          </span>
        </Link>
      </section>

      {/* Explore games */}
      <section aria-labelledby="explore-games-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="explore-games-heading" className="text-lg font-extrabold">
            Explore games
          </h2>
          <Link to="/rules" className="text-sm font-semibold underline" style={{ color: 'var(--pc-text)' }}>
            All rules
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {GAME_MODES.map((mode) => (
            <Link
              key={mode.id}
              to={mode.setupPath}
              className="pc-card flex flex-col gap-2.5 p-3.5 no-underline"
              style={{ color: 'var(--pc-text)' }}
            >
              <GameArtwork gameId={mode.id} />
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-bold text-sm">{mode.name}</span>
                <span className="text-xs shrink-0" style={{ color: 'var(--pc-text-muted)' }}>
                  {mode.playersLabel}
                </span>
              </div>
              <p className="text-xs" style={{ color: 'var(--pc-text-muted)' }}>
                {mode.summary}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
