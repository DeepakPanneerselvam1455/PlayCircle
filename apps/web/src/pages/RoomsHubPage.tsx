import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { PlusSquare, Users, Wifi } from 'lucide-react';

export function RoomsHubPage() {
  const [params] = useSearchParams();
  const code = params.get('code');

  // Preserve invitation deep links like /rooms?code=X7KM92 directly into /rooms/join
  if (code) {
    return <Navigate to={`/rooms/join?code=${encodeURIComponent(code)}`} replace />;
  }

  return (
    <section className="space-y-5" aria-labelledby="rooms-hub-heading">
      <div>
        <h1 id="rooms-hub-heading" className="text-2xl font-extrabold tracking-tight">
          Private Rooms
        </h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--pc-text-muted)' }}>
          Choose whether to create a room, join with a code, or play over local Wi-Fi.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Link
          to="/rooms/create"
          className="pc-card flex flex-col gap-2.5 p-5 no-underline"
          style={{ color: 'var(--pc-text)' }}
        >
          <PlusSquare className="h-6 w-6" style={{ color: 'var(--pc-accent)' }} aria-hidden="true" />
          <h2 className="text-base font-bold">Create room</h2>
          <p className="text-sm" style={{ color: 'var(--pc-text-muted)' }}>
            Pick a game, seat limit, optional PIN and host approval. Share the code or QR after the
            server confirms the room.
          </p>
        </Link>

        <Link
          to="/rooms/join"
          className="pc-card flex flex-col gap-2.5 p-5 no-underline"
          style={{ color: 'var(--pc-text)' }}
        >
          <Users className="h-6 w-6" style={{ color: 'var(--pc-accent)' }} aria-hidden="true" />
          <h2 className="text-base font-bold">Join room</h2>
          <p className="text-sm" style={{ color: 'var(--pc-text-muted)' }}>
            Paste or type a six-character invitation code and enter the PIN if the host set one.
          </p>
        </Link>

        <Link
          to="/rooms/lan"
          className="pc-card flex flex-col gap-2.5 p-5 no-underline"
          style={{ color: 'var(--pc-text)' }}
        >
          <Wifi className="h-6 w-6" style={{ color: 'var(--pc-accent)' }} aria-hidden="true" />
          <h2 className="text-base font-bold">Wi-Fi play (LAN)</h2>
          <p className="text-sm" style={{ color: 'var(--pc-text-muted)' }}>
            Play on separate devices over one private Wi-Fi or hotspot using a laptop host.
          </p>
        </Link>
      </div>
    </section>
  );
}
