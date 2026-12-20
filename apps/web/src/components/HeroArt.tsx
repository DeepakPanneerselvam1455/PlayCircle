/**
 * Original decorative PlayCircle hero illustration combining:
 * - A winding board path
 * - Distinct colour-independent symbol tokens (Ring, Peak, Kite, Spark)
 * - A small fan of original Prism Cards
 */
export function HeroArt() {
  return (
    <div
      className="mx-auto w-full max-w-[440px] select-none pointer-events-none"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 440 340"
        width="440"
        height="340"
        className="h-auto w-full block"
      >
        <defs>
          <linearGradient id="pcBoardBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1E2946" />
            <stop offset="100%" stopColor="#121A30" />
          </linearGradient>
          <linearGradient id="pcVioletPath" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
        </defs>

        {/* Soft ambient backdrop disc */}
        <circle cx="220" cy="170" r="142" fill="rgba(124, 58, 237, 0.14)" />

        {/* Stylized winding board card */}
        <rect
          x="36"
          y="42"
          width="292"
          height="226"
          rx="26"
          fill="url(#pcBoardBg)"
          stroke="#475569"
          strokeWidth="2"
        />

        {/* Winding board track */}
        <path
          d="M 72 222 L 288 222 Q 302 222 302 204 L 302 168 Q 302 150 284 150 L 82 150 Q 64 150 64 132 L 64 98 Q 64 80 82 80 L 282 80"
          fill="none"
          stroke="url(#pcVioletPath)"
          strokeWidth="22"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.92"
        />

        {/* Track tile dots */}
        <g fill="#F8FAFC" opacity="0.88">
          <circle cx="96" cy="222" r="3" />
          <circle cx="144" cy="222" r="3" />
          <circle cx="192" cy="222" r="3" />
          <circle cx="240" cy="222" r="3" />
          <circle cx="240" cy="150" r="3" />
          <circle cx="192" cy="150" r="3" />
          <circle cx="144" cy="150" r="3" />
          <circle cx="112" cy="80" r="3" />
          <circle cx="164" cy="80" r="3" />
          <circle cx="216" cy="80" r="3" />
        </g>

        {/* Ladder accent */}
        <g stroke="#34D399" strokeWidth="3.5" strokeLinecap="round">
          <line x1="120" y1="222" x2="152" y2="150" />
          <line x1="138" y1="222" x2="170" y2="150" />
          <line x1="126" y1="204" x2="146" y2="204" />
          <line x1="136" y1="186" x2="156" y2="186" />
          <line x1="145" y1="168" x2="165" y2="168" />
        </g>

        {/* Token 1: Ring (Violet) */}
        <g transform="translate(88, 222)">
          <circle r="15" fill="#0B1020" stroke="#A78BFA" strokeWidth="4" />
          <text textAnchor="middle" dominantBaseline="central" fill="#F8FAFC" fontSize="14" fontWeight="700">
            ○
          </text>
        </g>

        {/* Token 2: Peak (Sky) */}
        <g transform="translate(264, 150)">
          <circle r="15" fill="#0B1020" stroke="#38BDF8" strokeWidth="4" />
          <text textAnchor="middle" dominantBaseline="central" fill="#F8FAFC" fontSize="13" fontWeight="700">
            △
          </text>
        </g>

        {/* Token 3: Kite (Emerald) */}
        <g transform="translate(188, 80)">
          <circle r="15" fill="#0B1020" stroke="#34D399" strokeWidth="4" />
          <text textAnchor="middle" dominantBaseline="central" fill="#F8FAFC" fontSize="14" fontWeight="700">
            ◇
          </text>
        </g>

        {/* Finish flag badge */}
        <g transform="translate(282, 80)">
          <circle r="17" fill="#FBBF24" />
          <text textAnchor="middle" dominantBaseline="central" fill="#0B1020" fontSize="14" fontWeight="800">
            ★
          </text>
        </g>

        {/* Fan of 3 original Prism Cards */}
        <g transform="translate(298, 206) rotate(-14)">
          <rect x="-32" y="-44" width="64" height="92" rx="12" fill="#0B1020" stroke="#FB7185" strokeWidth="3.5" />
          <text x="0" y="-12" textAnchor="middle" fill="#FB7185" fontSize="18" fontWeight="800">◆</text>
          <text x="0" y="18" textAnchor="middle" fill="#F8FAFC" fontSize="16" fontWeight="800">7</text>
        </g>

        <g transform="translate(332, 212) rotate(2)">
          <rect x="-32" y="-44" width="64" height="92" rx="12" fill="#0B1020" stroke="#38BDF8" strokeWidth="3.5" />
          <text x="0" y="-12" textAnchor="middle" fill="#38BDF8" fontSize="18" fontWeight="800">●</text>
          <text x="0" y="18" textAnchor="middle" fill="#F8FAFC" fontSize="14" fontWeight="800">FLIP</text>
        </g>

        <g transform="translate(366, 224) rotate(18)">
          <rect x="-32" y="-44" width="64" height="92" rx="12" fill="#1E1B4B" stroke="#C084FC" strokeWidth="3.5" />
          <text x="0" y="-10" textAnchor="middle" fill="#C084FC" fontSize="22" fontWeight="800">✦</text>
          <text x="0" y="20" textAnchor="middle" fill="#F8FAFC" fontSize="12" fontWeight="800">PRISM</text>
        </g>
      </svg>
    </div>
  );
}
