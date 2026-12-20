import { Link } from 'react-router-dom';
import { GAME_MODES } from '@playcircle/core';

export function RulesPage() {
  return (
    <div className="space-y-6">
      <section className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight">Game Rules</h1>
        <p className="text-sm" style={{ color: 'var(--pc-text-muted)' }}>
          Quick player guides for every PlayCircle game mode.
        </p>
      </section>

      <div className="space-y-4">
        {GAME_MODES.map((mode) => (
          <article key={mode.id} id={mode.id} className="pc-card p-5 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-extrabold">{mode.name}</h2>
              <span className="text-xs font-semibold" style={{ color: 'var(--pc-text-muted)' }}>
                {mode.playersLabel} ·{' '}
                {mode.supportsComputers ? 'Human or computer' : 'Humans only'}
              </span>
            </div>

            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div className="pc-card-elevated p-3">
                <dt className="font-bold">Objective</dt>
                <dd className="mt-1" style={{ color: 'var(--pc-text-muted)' }}>
                  {mode.rules.objective}
                </dd>
              </div>
              <div className="pc-card-elevated p-3">
                <dt className="font-bold">Your turn</dt>
                <dd className="mt-1" style={{ color: 'var(--pc-text-muted)' }}>
                  {mode.rules.yourTurn}
                </dd>
              </div>
              <div className="pc-card-elevated p-3">
                <dt className="font-bold">Special cases</dt>
                <dd className="mt-1" style={{ color: 'var(--pc-text-muted)' }}>
                  {mode.rules.specialCases}
                </dd>
              </div>
              <div className="pc-card-elevated p-3">
                <dt className="font-bold">How to win or finish</dt>
                <dd className="mt-1" style={{ color: 'var(--pc-text-muted)' }}>
                  {mode.rules.howToWin}
                </dd>
              </div>
            </dl>

            <div className="pt-1">
              <Link to={mode.setupPath} className="pc-btn-secondary text-sm no-underline">
                Play {mode.shortName}
              </Link>
            </div>
          </article>
        ))}
      </div>

      <section id="privacy" className="pc-card p-5 space-y-2">
        <h2 className="text-lg font-bold">Guest privacy</h2>
        <p className="text-sm" style={{ color: 'var(--pc-text-muted)' }}>
          PlayCircle requires no account, email or password. Your guest nickname, avatar, theme and
          local saves live strictly on this browser origin in IndexedDB. Truth or Dare comfort limits
          intersect privately without revealing who set them, and no answers are ever uploaded.
        </p>
      </section>

      <section id="about" className="pc-card p-5 space-y-2">
        <h2 className="text-lg font-bold">About PlayCircle & Help</h2>
        <p className="text-sm" style={{ color: 'var(--pc-text-muted)' }}>
          Keyboard controls: Tab and Shift+Tab move focus, Enter or Space activates controls, and
          Escape closes dialogs while returning focus to the button you pressed. PlayCircle is free
          to use with zero ads.
        </p>
        <p className="text-xs" style={{ color: 'var(--pc-text-muted)' }}>
          App version 1.0.0 · Local-first Progressive Web App
        </p>
      </section>
    </div>
  );
}
