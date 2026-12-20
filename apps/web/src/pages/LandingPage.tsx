import { Link } from 'react-router-dom';
import { ArrowRight, Download, Globe, Smartphone, Wifi } from 'lucide-react';
import { AVAILABLE_GAME_MODES, GAME_MODES } from '@playcircle/core';
import { BrandMark } from '../components/BrandMark.js';
import { GameArtwork } from '../components/GameArtwork.js';
import { HeroArt } from '../components/HeroArt.js';
import { useAppStore } from '../stores/useAppStore.js';

export function LandingPage() {
  const installPrompt = useAppStore((s) => s.installPrompt);
  const triggerInstall = useAppStore((s) => s.triggerInstall);

  const isStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(display-mode: standalone)').matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true);

  return (
    <div className="min-h-screen flex flex-col">
      <a href="#landing-main" className="skip-link">
        Skip to main content
      </a>

      <header
        className="border-b"
        style={{ backgroundColor: 'var(--pc-surface)', borderColor: 'var(--pc-border)' }}
      >
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            to="/"
            className="pc-touch-target inline-flex items-center gap-2.5 rounded-xl pr-2 no-underline"
            style={{ color: 'var(--pc-text)' }}
          >
            <BrandMark size={36} />
            <span className="text-lg font-extrabold tracking-tight">PlayCircle</span>
          </Link>

          <nav aria-label="Introduction navigation" className="flex items-center gap-2">
            <a
              href="#how-to-play"
              className="pc-touch-target inline-flex items-center rounded-xl px-3 text-sm font-semibold no-underline"
              style={{ color: 'var(--pc-text)' }}
            >
              How to play
            </a>
            <Link to="/rooms/join" className="pc-btn-secondary text-sm no-underline">
              Join a room
            </Link>
          </nav>
        </div>
      </header>

      <main id="landing-main" className="flex-1">
        {/* Hero */}
        <section className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:py-16">
          <div className="space-y-5 lg:col-span-6">
            <h1 className="text-3xl font-extrabold tracking-tight leading-tight sm:text-5xl">
              Game night, wherever your friends are.
            </h1>
            <p className="text-base sm:text-lg leading-relaxed" style={{ color: 'var(--pc-text-muted)' }}>
              Share one phone, join a private room online, or play together over local Wi-Fi.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Link to="/home" className="pc-btn-primary px-6 py-3 text-base no-underline">
                Start playing
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/rooms/join" className="pc-btn-secondary px-6 py-3 text-base no-underline">
                Join a room
              </Link>
            </div>
            <p className="text-sm font-semibold" style={{ color: 'var(--pc-text-muted)' }}>
              No account required.
            </p>
          </div>

          <div className="lg:col-span-6">
            <HeroArt />
          </div>
        </section>

        {/* Three connection modes */}
        <section
          id="how-to-play"
          tabIndex={-1}
          aria-labelledby="ways-heading"
          className="border-y"
          style={{ backgroundColor: 'var(--pc-surface)', borderColor: 'var(--pc-border)' }}
        >
          <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
            <h2 id="ways-heading" className="text-2xl font-extrabold tracking-tight">
              Three ways to play
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
              <article className="pc-card-elevated p-5 space-y-2">
                <Globe className="h-6 w-6" style={{ color: 'var(--pc-accent)' }} aria-hidden="true" />
                <h3 className="text-base font-bold">Online rooms</h3>
                <p className="text-sm" style={{ color: 'var(--pc-text-muted)' }}>
                  Online rooms need internet and a reachable room server.
                </p>
              </article>

              <article className="pc-card-elevated p-5 space-y-2">
                <Smartphone className="h-6 w-6" style={{ color: 'var(--pc-accent)' }} aria-hidden="true" />
                <h3 className="text-base font-bold">Same-device offline</h3>
                <p className="text-sm" style={{ color: 'var(--pc-text-muted)' }}>
                  Same-device play works offline after the required game files are saved.
                </p>
              </article>

              <article className="pc-card-elevated p-5 space-y-2">
                <Wifi className="h-6 w-6" style={{ color: 'var(--pc-accent)' }} aria-hidden="true" />
                <h3 className="text-base font-bold">Local Wi-Fi (LAN)</h3>
                <p className="text-sm" style={{ color: 'var(--pc-text-muted)' }}>
                  Separate devices can play on one private Wi-Fi network through a laptop running the
                  room server.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Six-game catalogue preview */}
        <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6" aria-labelledby="games-preview-heading">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="games-preview-heading" className="text-2xl font-extrabold tracking-tight">
              Games in PlayCircle
            </h2>
            <p className="text-sm font-semibold" style={{ color: 'var(--pc-text-muted)' }}>
              {AVAILABLE_GAME_MODES.length} playable modes
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {GAME_MODES.map((game) => (
              <article key={game.id} className="pc-card flex flex-col gap-3 p-4">
                <GameArtwork gameId={game.id} />
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold">{game.name}</h3>
                    <span
                      className="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--pc-success-bg)',
                        color: 'var(--pc-text)',
                        border: '1px solid var(--pc-success)',
                      }}
                    >
                      {game.availability === 'available' ? 'Available' : 'Planned'}
                    </span>
                  </div>
                  <p className="text-xs font-semibold" style={{ color: 'var(--pc-text-muted)' }}>
                    {game.playersLabel} ·{' '}
                    {game.supportsComputers ? 'Human or computer' : 'Humans only'}
                  </p>
                  <p className="text-sm" style={{ color: 'var(--pc-text-muted)' }}>
                    {game.summary}
                  </p>
                </div>
                {game.availability === 'available' ? (
                  <Link
                    to={game.setupPath}
                    className="pc-btn-secondary w-full text-sm no-underline"
                  >
                    Set up {game.shortName}
                  </Link>
                ) : null}
              </article>
            ))}
          </div>
        </section>

        {/* Install & offline readiness */}
        <section
          className="border-t"
          style={{ backgroundColor: 'var(--pc-surface)', borderColor: 'var(--pc-border)' }}
          aria-labelledby="install-heading"
        >
          <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 space-y-4">
            <h2 id="install-heading" className="text-2xl font-extrabold tracking-tight">
              Play anywhere — even offline
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--pc-text-muted)' }}>
              Open PlayCircle in your browser while online, wait for the <strong>Offline Ready</strong>{' '}
              status on Home or Settings, and optionally add it to your home screen before travel.
              On Android Chrome choose <em>Install app</em>; on iPhone Safari tap <em>Share</em> then{' '}
              <em>Add to Home Screen</em>.
            </p>
            <div className="flex flex-wrap gap-3">
              {installPrompt && !isStandalone ? (
                <button
                  type="button"
                  className="pc-btn-primary text-sm"
                  onClick={() => void triggerInstall()}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Install app
                </button>
              ) : null}
              <Link to="/home" className="pc-btn-secondary text-sm no-underline">
                Play in browser
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer
        className="border-t px-4 py-6 sm:px-6"
        style={{ borderColor: 'var(--pc-border)', color: 'var(--pc-text-muted)' }}
      >
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 text-sm">
          <span>PlayCircle · Free private guest games · Zero ads</span>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-4">
            <Link to="/rules" className="underline" style={{ color: 'var(--pc-text)' }}>
              Rules
            </Link>
            <Link to="/rules#privacy" className="underline" style={{ color: 'var(--pc-text)' }}>
              Guest privacy
            </Link>
            <Link to="/rules#about" className="underline" style={{ color: 'var(--pc-text)' }}>
              Help
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
