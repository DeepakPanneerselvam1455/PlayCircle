import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Info } from 'lucide-react';
import { PreviewBadge } from '../components/PreviewBadge.js';

interface PreviewContent {
  readonly title: string;
  readonly milestone: string;
  readonly description: string;
  readonly details: readonly string[];
}

const PREVIEW_MAP: Record<string, PreviewContent> = {
  'create-room': {
    title: 'Create Room (Lobby Preview)',
    milestone: 'V0.2',
    description:
      'Room creation and live lobby management are not enabled in V0.1. No network request or server session is created from this screen.',
    details: [
      'Planned options: game selection, seat count, rule preset, optional PIN and host approval.',
      'Lobby will display room code, copy/share controls, QR entry (offline bundled encoder) and Ready status.',
      'Connection indicator will clearly distinguish Online (internet service) vs LAN (laptop Wi-Fi).',
    ],
  },
  'join-room': {
    title: 'Join Room (Preview)',
    milestone: 'V0.2',
    description:
      'Joining live rooms is scheduled for V0.2. This preview avoids sending guests into an unfinished room.',
    details: [
      'Planned flow: paste room code or invite link, optional PIN, wait for host approval when enabled.',
      'Duplicate tab detection, reconnect recovery and host transfer are tested in V0.2.',
    ],
  },
  'wifi-play': {
    title: 'Wi-Fi Play / LAN (Preview)',
    milestone: 'V0.2',
    description:
      'Laptop-hosted private Wi-Fi rooms arrive in V0.2. No cloud service is required during LAN matches.',
    details: [
      'Trusted local HTTP address serves the same compiled web build.',
      'For offline installation, use the hosted HTTPS site rather than plain local HTTP.',
    ],
  },
  'play-offline': {
    title: 'Play Offline (Match Preview)',
    milestone: 'V0.3',
    description:
      'Playable offline matches start with Snakes and Ladders in V0.3 across offline, LAN and online modes.',
    details: [
      'Match screen will show current player in text + symbol + colour, latest action, legal controls and connection badge.',
      'Results will show placements, elapsed time, Rematch and Leave with local storage disclosure.',
    ],
  },
};

const FALLBACK_PREVIEW: PreviewContent = {
  title: 'Feature Preview',
  milestone: 'Upcoming',
  description: 'This screen is a V0.1 placeholder preview and does not start an active session.',
  details: ['Return Home to edit your guest profile, pick a mode or test offline cache readiness.'],
};

export function PreviewPage() {
  const { area } = useParams<{ area: string }>();
  const content = (area ? PREVIEW_MAP[area] : undefined) ?? FALLBACK_PREVIEW;

  return (
    <section className="pc-card p-5 space-y-4" aria-labelledby="preview-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 id="preview-heading" className="text-xl font-extrabold tracking-tight">
          {content.title}
        </h1>
        <PreviewBadge label={`Planned for ${content.milestone}`} />
      </div>

      <div
        className="flex items-start gap-3 rounded-xl p-4 text-sm"
        style={{
          backgroundColor: 'var(--pc-accent-soft)',
          border: '1px solid var(--pc-accent)',
        }}
      >
        <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <p>{content.description}</p>
      </div>

      <ul className="space-y-2 text-sm list-disc pl-5" style={{ color: 'var(--pc-text-muted)' }}>
        {content.details.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>

      <div className="pt-2">
        <Link to="/" className="pc-btn-secondary no-underline text-sm">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Home
        </Link>
      </div>
    </section>
  );
}
