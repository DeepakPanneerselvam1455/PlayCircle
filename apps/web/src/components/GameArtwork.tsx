import type { GameModeId } from '@playcircle/core';

interface GameArtworkProps {
  gameId: GameModeId;
}

/** Lightweight original local SVG thumbnails for each PlayCircle mode (zero external assets). */
export function GameArtwork({ gameId }: GameArtworkProps) {
  return (
    <div
      className="h-24 w-full overflow-hidden rounded-xl border select-none"
      style={{ borderColor: 'var(--pc-border)', backgroundColor: '#0F172A' }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 240 96"
        preserveAspectRatio="xMidYMid slice"
        width="240"
        height="96"
        className="h-full w-full block"
      >
        {gameId === 'snakes-and-ladders' ? (
          <g>
            <rect width="240" height="96" fill="#131E36" />
            <path d="M24 72 H216 M24 48 H216 M24 24 H216" stroke="#334155" strokeWidth="2" />
            <path d="M72 78 L112 20 M90 78 L130 20 M80 62 H102 M91 46 H113 M102 30 H124" stroke="#34D399" strokeWidth="3" strokeLinecap="round" />
            <path d="M180 22 C152 38, 200 54, 158 76" fill="none" stroke="#FB7185" strokeWidth="5" strokeLinecap="round" />
            <circle cx="48" cy="72" r="9" fill="#7C3AED" stroke="#F8FAFC" strokeWidth="2" />
            <circle cx="158" cy="24" r="9" fill="#38BDF8" stroke="#F8FAFC" strokeWidth="2" />
          </g>
        ) : gameId === 'truth-or-dare' ? (
          <g>
            <rect width="240" height="96" fill="#1F1638" />
            <rect x="44" y="18" width="76" height="60" rx="12" fill="#0B1020" stroke="#A78BFA" strokeWidth="3" />
            <text x="82" y="54" textAnchor="middle" fill="#F8FAFC" fontSize="14" fontWeight="800">TRUTH</text>
            <rect x="128" y="18" width="76" height="60" rx="12" fill="#0B1020" stroke="#FB7185" strokeWidth="3" />
            <text x="166" y="54" textAnchor="middle" fill="#F8FAFC" fontSize="14" fontWeight="800">DARE</text>
          </g>
        ) : gameId === 'ludo' ? (
          <g>
            <rect width="240" height="96" fill="#121C32" />
            <rect x="64" y="10" width="38" height="32" rx="6" fill="#7C3AED" />
            <rect x="138" y="10" width="38" height="32" rx="6" fill="#38BDF8" />
            <rect x="64" y="54" width="38" height="32" rx="6" fill="#FBBF24" />
            <rect x="138" y="54" width="38" height="32" rx="6" fill="#34D399" />
            <polygon points="120,30 138,48 120,66 102,48" fill="#F8FAFC" />
          </g>
        ) : gameId === 'cards-classic' ? (
          <g>
            <rect width="240" height="96" fill="#111C33" />
            <g transform="translate(88, 48) rotate(-12)">
              <rect x="-22" y="-32" width="44" height="64" rx="8" fill="#0B1020" stroke="#FB7185" strokeWidth="3" />
              <text x="0" y="6" textAnchor="middle" fill="#FB7185" fontSize="18" fontWeight="800">◆</text>
            </g>
            <g transform="translate(120, 46)">
              <rect x="-22" y="-32" width="44" height="64" rx="8" fill="#0B1020" stroke="#38BDF8" strokeWidth="3" />
              <text x="0" y="6" textAnchor="middle" fill="#38BDF8" fontSize="18" fontWeight="800">●</text>
            </g>
            <g transform="translate(152, 48) rotate(12)">
              <rect x="-22" y="-32" width="44" height="64" rx="8" fill="#0B1020" stroke="#34D399" strokeWidth="3" />
              <text x="0" y="6" textAnchor="middle" fill="#34D399" fontSize="18" fontWeight="800">▲</text>
            </g>
          </g>
        ) : gameId === 'cards-extreme' ? (
          <g>
            <rect width="240" height="96" fill="#23122E" />
            <g transform="translate(94, 48) rotate(-10)">
              <rect x="-24" y="-34" width="48" height="68" rx="9" fill="#0B1020" stroke="#C084FC" strokeWidth="3.5" />
              <text x="0" y="6" textAnchor="middle" fill="#C084FC" fontSize="16" fontWeight="800">✦</text>
            </g>
            <g transform="translate(146, 48) rotate(10)">
              <rect x="-24" y="-34" width="48" height="68" rx="9" fill="#0B1020" stroke="#FBBF24" strokeWidth="3.5" />
              <text x="0" y="6" textAnchor="middle" fill="#FBBF24" fontSize="15" fontWeight="800">+10</text>
            </g>
          </g>
        ) : (
          <g>
            <rect width="240" height="96" fill="#1E293B" />
            {[0, 1, 2, 3, 4, 5].map((c) =>
              [0, 1, 2].map((r) => (
                <rect
                  key={`${c}-${r}`}
                  x={48 + c * 24}
                  y={12 + r * 24}
                  width="24"
                  height="24"
                  fill={(c + r) % 2 === 0 ? '#CBD5E1' : '#334155'}
                />
              )),
            )}
            <text x="96" y="56" textAnchor="middle" fill="#FFFFFF" fontSize="26" fontWeight="700">♔</text>
            <text x="144" y="56" textAnchor="middle" fill="#0B1020" fontSize="26" fontWeight="700">♞</text>
          </g>
        )}
      </svg>
    </div>
  );
}
