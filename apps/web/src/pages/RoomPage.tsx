import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { ArrowLeft, Copy, Lock, Play, QrCode, Unlock } from 'lucide-react';
import { GAME_MODES, getGameModeMeta, getValidSeatCounts, type GameModeId } from '@playcircle/core';
import type { GameStatePush, RoomUpdatePayload } from '@playcircle/protocol';
import type { PrismColor, PrismPlayerView } from '@playcircle/game-cards';
import type { ChessPlayerView } from '@playcircle/game-chess';
import type { LudoPlayerView } from '@playcircle/game-ludo';
import type { SnakesPlayerView } from '@playcircle/game-snakes-ladders';
import type { TodDifficulty, TodGroup, TodPlayerView } from '@playcircle/game-truth-or-dare';
import { RoomSocketClient } from '../adapters/roomClient.js';
import { MatchStage, type MatchTheme } from '../components/match/MatchStage.js';
import { ChessBoardView } from '../games/ChessBoardView.js';
import { LudoBoard } from '../games/LudoBoard.js';
import { PrismCardsView } from '../games/PrismCardsView.js';
import { SnakesBoard } from '../games/SnakesBoard.js';
import { TruthOrDareView } from '../games/TruthOrDareView.js';
import { useAppStore } from '../stores/useAppStore.js';

interface RoomPageProps {
  mode: 'create' | 'join' | 'lan';
}

export function RoomPage({ mode }: RoomPageProps) {
  const [searchParams] = useSearchParams();
  const profile = useAppStore((s) => s.profile);
  const selectedMode = useAppStore((s) => s.selectedMode);
  const setSelectedMode = useAppStore((s) => s.setSelectedMode);

  const clientRef = useRef<RoomSocketClient | null>(null);
  const joinInputRef = useRef<HTMLInputElement | null>(null);

  const urlCode = (searchParams.get('code') ?? '').toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 6);
  const urlGame = searchParams.get('game') as GameModeId | null;

  const [lanRole, setLanRole] = useState<'host' | 'join'>('join');
  const [serverUrl, setServerUrl] = useState(
    typeof window !== 'undefined' ? window.location.origin : 'http://127.0.0.1:3001',
  );
  const [roomCodeInput, setRoomCodeInput] = useState(urlCode);
  const [pinInput, setPinInput] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(getGameModeMeta(selectedMode)?.maxPlayers ?? 4);
  const [todGroup, setTodGroup] = useState<TodGroup>('friends');
  const [todDifficulty, setTodDifficulty] = useState<TodDifficulty>('normal');
  const [todAdultOptIn, setTodAdultOptIn] = useState(false);
  const [requireApproval, setRequireApproval] = useState(false);
  const [pending, setPending] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const actionLock = useRef(false);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [mySeatId, setMySeatId] = useState<string | null>(null);
  const [room, setRoom] = useState<RoomUpdatePayload | null>(null);
  const [gameState, setGameState] = useState<GameStatePush | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  useEffect(() => {
    if (urlGame && getGameModeMeta(urlGame)) {
      setSelectedMode(urlGame);
    }
  }, [urlGame, setSelectedMode]);

  useEffect(() => {
    const valid = getValidSeatCounts(selectedMode);
    if (valid.length > 0 && !valid.includes(maxPlayers)) {
      setMaxPlayers(valid[valid.length - 1] ?? 2);
    }
  }, [selectedMode, maxPlayers]);

  useEffect(() => {
    if (mode === 'join' && !room) {
      joinInputRef.current?.focus();
    }
  }, [mode, room]);

  useEffect(() => {
    return () => {
      clientRef.current?.disconnect();
    };
  }, []);

  const ensureConnected = () => {
    if (!clientRef.current) {
      clientRef.current = new RoomSocketClient();
    }
    const client = clientRef.current;
    client.connect(serverUrl);
    client.onRoomUpdate((update) => setRoom(update));
    client.onGameState((push) => setGameState(push));
    client.onGameFinish((finish) => {
      setStatusMessage(
        `Match finished (${finish.reason}). Winner: ${finish.placements[0]?.nickname ?? '—'}`,
      );
    });
    client.onRoomClosed((payload) => {
      setRoom(null);
      setGameState(null);
      setMySeatId(null);
      setActionError(null);
      setErrorMessage(null);
      setStatusMessage(payload.message);
    });
    return client;
  };

  const handleCreate = async () => {
    if (pending) return;
    setPending(true);
    setErrorMessage(null);
    setStatusMessage('Creating room…');
    try {
      const client = ensureConnected();
      const res = await client.createRoom({
        gameId: selectedMode,
        nickname: profile.nickname,
        avatar: profile.avatar,
        maxPlayers,
        requireApproval,
        lockOnStart: true,
        ...(pinInput.trim() ? { pin: pinInput.trim() } : {}),
        ...(selectedMode === 'truth-or-dare'
          ? {
              options: {
                group: todGroup,
                difficulty: todDifficulty,
                adultOptIn:
                  todAdultOptIn && (todDifficulty === 'hard' || todDifficulty === 'very-hard'),
              },
            }
          : {}),
      });
      if (!res.ok || !res.data) {
        setErrorMessage(res.message ?? 'Could not create room.');
        setStatusMessage(null);
        return;
      }
      setMySeatId(res.data.seatId);
      setStatusMessage(`Room ${res.data.roomCode} ready.`);
    } finally {
      setPending(false);
    }
  };

  const handleJoin = async () => {
    if (pending) return;
    const normalized = roomCodeInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (normalized.length !== 6) {
      setErrorMessage('Enter a valid 6-character room code.');
      return;
    }
    setPending(true);
    setErrorMessage(null);
    setStatusMessage('Joining room…');
    try {
      const client = ensureConnected();
      const res = await client.joinRoom({
        roomCode: normalized,
        nickname: profile.nickname,
        avatar: profile.avatar,
        ...(pinInput.trim() ? { pin: pinInput.trim() } : {}),
      });
      if (!res.ok || !res.data) {
        setErrorMessage(res.message ?? 'Could not join room.');
        setStatusMessage(null);
        return;
      }
      if (res.data.status === 'pending') {
        setStatusMessage('Waiting for host approval…');
        return;
      }
      setMySeatId(res.data.seatId ?? null);
      setStatusMessage('Joined room successfully.');
    } finally {
      setPending(false);
    }
  };

  const showQr = async () => {
    if (!room) return;
    const joinUrl = `${serverUrl}/rooms/join?code=${encodeURIComponent(room.roomCode)}`;
    const url = await QRCode.toDataURL(joinUrl, { width: 220, margin: 2 });
    setQrDataUrl(url);
  };

  if (gameState && room && room.phase === 'playing') {
    const canAct = !pendingAction && gameState.activeSeatId === mySeatId;
    const send = (type: string, payload: Record<string, unknown> = {}) => {
      const client = clientRef.current;
      if (!client || actionLock.current) return;
      actionLock.current = true;
      setPendingAction(type);
      setActionError(null);
      void client
        .sendAction(room.roomId, gameState.matchId, gameState.version, type, payload)
        .then(async (res) => {
          if (res.ok) return;
          if (res.code === 'STALE_STATE' || res.code === 'SYNC_REQUIRED' || res.code === 'ACTION_CONFLICT') {
            const synced = await client.syncGame(room.roomId, gameState.matchId, gameState.version);
            if (synced.ok && synced.data) {
              setGameState((prev) =>
                prev && prev.matchId === gameState.matchId && prev.version <= synced.data!.version
                  ? {
                      ...prev,
                      activeSeatId: synced.data!.activeSeatId,
                      version: synced.data?.version ?? prev.version,
                      serverNow: synced.data?.serverNow ?? prev.serverNow,
                      view: synced.data?.view ?? prev.view,
                    }
                  : prev,
              );
              return;
            }
          }
          setActionError(res.message ?? 'Action was rejected. Please try again.');
        })
        .catch(() => setActionError('Connection interrupted. Please try again.'))
        .finally(() => {
          actionLock.current = false;
          setPendingAction(null);
        });
    };

    const themeMap: Record<GameModeId, MatchTheme> = {
      'cards-classic': 'emerald',
      'cards-extreme': 'copper',
      ludo: 'lacquer',
      chess: 'study',
      'snakes-and-ladders': 'jungle',
      'truth-or-dare': 'lounge',
    };
    const metaInfo = getGameModeMeta(room.gameId);

    return (
      <MatchStage
        title={metaInfo?.name ?? room.gameId}
        subtitle={`Room ${room.roomCode}`}
        theme={themeMap[room.gameId]}
        rulesHint={metaInfo ? `${metaInfo.rules.yourTurn} ${metaInfo.rules.specialCases}` : ''}
        onLeave={() => {
          void clientRef.current?.leaveRoom(room.roomId);
          setActionError(null);
          setRoom(null);
          setGameState(null);
        }}
      >
        {pendingAction === 'CHOOSE_TYPE' || pendingAction === 'REPLACE_PROMPT' ? (
          <div role="status" className="absolute top-16 left-1/2 z-50 -translate-x-1/2 rounded-full bg-black/90 px-4 py-2 text-white motion-safe:animate-pulse">
            Generating prompt...
          </div>
        ) : null}
        {actionError ? (
          <div
            role="alert"
            className="mx-auto mb-2 flex max-w-md items-center justify-between gap-3 rounded-xl border border-rose-400/70 bg-rose-950/85 px-3 py-2 text-xs font-semibold text-rose-100"
          >
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="rounded px-1.5 py-0.5 text-rose-200 hover:bg-rose-800/60 cursor-pointer"
              aria-label="Dismiss message"
            >
              ×
            </button>
          </div>
        ) : null}
        {room.gameId === 'snakes-and-ladders' ? (
          <SnakesBoard view={gameState.view as SnakesPlayerView} canAct={canAct} onRoll={() => send('ROLL_DICE')} />
        ) : null}
        {room.gameId === 'truth-or-dare' ? (
          <TruthOrDareView
            view={gameState.view as TodPlayerView}
            canAct={canAct}
            onChooseType={(promptType) => send('CHOOSE_TYPE', { promptType })}
            onComplete={() => send('COMPLETE_PROMPT')}
            onSkip={() => send('SKIP_PROMPT')}
            onReplace={() => send('REPLACE_PROMPT')}
            onReport={(promptId) => send('REPORT_PROMPT', { promptId })}
            onRestartPool={() => send('RESTART_POOL')}
          />
        ) : null}
        {room.gameId === 'ludo' ? (
          <LudoBoard
            view={gameState.view as LudoPlayerView}
            canAct={canAct}
            onRoll={() => send('ROLL_DICE')}
            onMoveToken={(tokenIndex) => send('MOVE_TOKEN', { tokenIndex })}
          />
        ) : null}
        {room.gameId === 'cards-classic' || room.gameId === 'cards-extreme' ? (
          <PrismCardsView
            view={gameState.view as PrismPlayerView}
            canAct={canAct}
            passDeviceMode={false}
            onPlayCard={(cardId, chosenColor?: PrismColor) =>
              send('PLAY_CARD', { cardId, ...(chosenColor ? { chosenColor } : {}) })
            }
            onDrawCard={() => send('DRAW_CARD')}
            onCallLast={() => send('CALL_LAST')}
            onResolveChallenge={(challenge) => send('RESOLVE_CHALLENGE', { challenge })}
          />
        ) : null}
        {room.gameId === 'chess' ? (
          <ChessBoardView
            view={gameState.view as ChessPlayerView}
            canAct={canAct}
            onMove={(from, to, promotion) =>
              send('MOVE', { from, to, ...(promotion ? { promotion } : {}) })
            }
            onResign={() => send('RESIGN')}
            onClaimDraw={(reason) => send('CLAIM_DRAW', { reason })}
          />
        ) : null}
      </MatchStage>
    );
  }

  if (room) {
    const me = room.seats.find((s) => s.seatId === mySeatId);
    const isHost = Boolean(me?.isHost);
    const allReady = room.seats.length >= 2 && room.seats.every((s) => s.ready);

    return (
      <section className="pc-card p-5 space-y-4" aria-labelledby="lobby-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 id="lobby-heading" className="text-xl font-extrabold">
              Private Room · {room.roomCode}
            </h1>
            <p className="text-xs" style={{ color: 'var(--pc-text-muted)' }}>
              {getGameModeMeta(room.gameId)?.name ?? room.gameId} · {room.locked ? 'Locked' : 'Open'} · v
              {room.roomVersion}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="pc-btn-secondary text-xs"
              onClick={() => void navigator.clipboard?.writeText(room.roomCode)}
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy code
            </button>
            <button type="button" className="pc-btn-secondary text-xs" onClick={() => void showQr()}>
              <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
              Show QR
            </button>
          </div>
        </div>

        {qrDataUrl ? (
          <div className="pc-card-elevated inline-block p-3 text-center">
            <img src={qrDataUrl} alt={`QR code to join room ${room.roomCode}`} width={180} height={180} />
          </div>
        ) : null}

        <ul className="space-y-2 list-none p-0">
          {room.seats.map((seat) => (
            <li key={seat.seatId} className="pc-card-elevated flex items-center justify-between px-4 py-2.5 text-sm">
              <span className="font-semibold">
                {seat.nickname} {seat.isHost ? '(Host)' : ''} {!seat.connected ? '· Offline' : ''}
              </span>
              <span className="text-xs font-bold">{seat.ready ? 'Ready' : 'Waiting'}</span>
            </li>
          ))}
        </ul>

        {isHost && room.pendingJoiners && room.pendingJoiners.length > 0 ? (
          <div className="pc-card-elevated p-3 space-y-2">
            <h2 className="text-xs font-bold uppercase">Pending Approvals</h2>
            {room.pendingJoiners.map((p) => (
              <div key={p.pendingId} className="flex items-center justify-between gap-2 text-sm">
                <span>{p.nickname}</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="pc-btn-primary text-xs"
                    onClick={() =>
                      void clientRef.current?.approveJoiner(room.roomId, room.roomVersion, p.pendingId, true)
                    }
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className="pc-btn-secondary text-xs"
                    onClick={() =>
                      void clientRef.current?.approveJoiner(room.roomId, room.roomVersion, p.pendingId, false)
                    }
                  >
                    Deny
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="pc-btn-primary text-sm"
            onClick={() =>
              void clientRef.current?.setReady(room.roomId, room.roomVersion, !me?.ready)
            }
          >
            {me?.ready ? 'Unready' : 'Mark Ready'}
          </button>

          {isHost ? (
            <>
              <button
                type="button"
                className="pc-btn-secondary text-sm"
                onClick={() =>
                  void clientRef.current?.setLocked(room.roomId, room.roomVersion, !room.locked)
                }
              >
                {room.locked ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                {room.locked ? 'Unlock' : 'Lock room'}
              </button>
              <button
                type="button"
                className="pc-btn-primary text-sm"
                disabled={!allReady}
                onClick={() => void clientRef.current?.startGame(room.roomId, room.roomVersion)}
              >
                <Play className="h-4 w-4" />
                Start game
              </button>
            </>
          ) : null}

          <button
            type="button"
            className="pc-btn-secondary text-sm"
            onClick={() => {
              void clientRef.current?.leaveRoom(room.roomId);
              setRoom(null);
              setGameState(null);
            }}
          >
            Leave
          </button>
        </div>
      </section>
    );
  }

  const validCounts = getValidSeatCounts(selectedMode);

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold tracking-tight">
          {mode === 'create'
            ? 'Create a room'
            : mode === 'join'
              ? 'Join a room'
              : 'Wi-Fi play (LAN)'}
        </h1>
        <Link to="/rooms" className="pc-btn-secondary text-xs no-underline">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          All room options
        </Link>
      </div>

      {errorMessage ? (
        <p role="alert" className="pc-card p-3 text-sm font-semibold" style={{ borderColor: 'var(--pc-danger)', color: 'var(--pc-danger)' }}>
          {errorMessage}
        </p>
      ) : null}
      {statusMessage ? (
        <p role="status" className="text-sm" style={{ color: 'var(--pc-text-muted)' }}>
          {statusMessage}
        </p>
      ) : null}

      {mode === 'lan' ? (
        <section className="pc-card p-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={lanRole === 'host'}
              onClick={() => setLanRole('host')}
              className="pc-btn-secondary text-sm"
              style={{
                borderColor: lanRole === 'host' ? 'var(--pc-accent)' : 'var(--pc-border)',
                backgroundColor: lanRole === 'host' ? 'var(--pc-accent-soft)' : 'var(--pc-surface-elevated)',
              }}
            >
              Host on a laptop
            </button>
            <button
              type="button"
              aria-pressed={lanRole === 'join'}
              onClick={() => setLanRole('join')}
              className="pc-btn-secondary text-sm"
              style={{
                borderColor: lanRole === 'join' ? 'var(--pc-accent)' : 'var(--pc-border)',
                backgroundColor: lanRole === 'join' ? 'var(--pc-accent-soft)' : 'var(--pc-surface-elevated)',
              }}
            >
              Join a host
            </button>
          </div>

          <p className="text-sm" style={{ color: 'var(--pc-text-muted)' }}>
            Use only on trusted private Wi-Fi or a phone hotspot. Ordinary local HTTP is not
            encrypted; do not reuse cloud credentials.
          </p>

          {lanRole === 'host' ? (
            <div className="pc-card-elevated p-4 space-y-2 text-sm">
              <p className="font-bold">Start the laptop room host</p>
              <p style={{ color: 'var(--pc-text-muted)' }}>
                Run <code>scripts\Start-PlayCircle.bat</code> on Windows (or <code>pnpm lan</code>),
                then share the printed QR code or local address with guests on the same Wi-Fi.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <label className="block text-sm font-semibold">
                Host address (e.g. http://192.168.1.10:3002)
                <input
                  type="url"
                  className="pc-input mt-1"
                  value={serverUrl}
                  onChange={(e) => setServerUrl(e.target.value)}
                />
              </label>
              <label className="block text-sm font-semibold">
                6-character room code
                <input
                  type="text"
                  className="pc-input mt-1 uppercase"
                  maxLength={6}
                  placeholder="X7KM92"
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                />
              </label>
              <button
                type="button"
                disabled={pending}
                className="pc-btn-primary w-full"
                onClick={() => void handleJoin()}
              >
                Join laptop room
              </button>
            </div>
          )}
        </section>
      ) : null}

      {mode === 'create' ? (
        <section className="pc-card p-5 space-y-4">
          <label className="block text-sm font-semibold">
            Game mode
            <select
              className="pc-input mt-1"
              value={selectedMode}
              onChange={(e) => setSelectedMode(e.target.value as GameModeId)}
            >
              {GAME_MODES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.playersLabel})
                </option>
              ))}
            </select>
          </label>

          {validCounts.length > 1 ? (
            <label className="block text-sm font-semibold">
              Max players
              <select
                className="pc-input mt-1"
                value={maxPlayers}
                onChange={(e) => setMaxPlayers(Number(e.target.value))}
              >
                {validCounts.map((n) => (
                  <option key={n} value={n}>
                    {n} players
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <p className="text-xs font-semibold" style={{ color: 'var(--pc-text-muted)' }}>
              Fixed 2-player match capacity.
            </p>
          )}

          {selectedMode === 'truth-or-dare' ? (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block text-sm font-semibold">
                  Group
                  <select
                    className="pc-input mt-1"
                    value={todGroup}
                    onChange={(e) => setTodGroup(e.target.value as TodGroup)}
                  >
                    <option value="friends">Friends</option>
                    <option value="dating">Lovers / Dating</option>
                    <option value="married">Married Couples</option>
                  </select>
                </label>
                <label className="block text-sm font-semibold">
                  Level / Difficulty
                  <select
                    className="pc-input mt-1"
                    value={todDifficulty}
                    onChange={(e) => setTodDifficulty(e.target.value as TodDifficulty)}
                  >
                    <option value="normal">Normal</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                    <option value="very-hard">Very Hard</option>
                  </select>
                </label>
              </div>
              {todDifficulty === 'hard' || todDifficulty === 'very-hard' ? (
                <label className="text-xs font-semibold inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={todAdultOptIn}
                    onChange={(e) => setTodAdultOptIn(e.target.checked)}
                  />
                  18+ Spicy / Unfiltered prompts (Hard &amp; Very Hard only, points disabled)
                </label>
              ) : null}
            </div>
          ) : null}

          <label className="block text-sm font-semibold">
            Optional PIN (4–6 digits)
            <input
              type="text"
              className="pc-input mt-1"
              inputMode="numeric"
              maxLength={6}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
            />
          </label>

          <label className="text-sm font-semibold inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={requireApproval}
              onChange={(e) => setRequireApproval(e.target.checked)}
            />
            Require host approval before players enter
          </label>

          <button
            type="button"
            disabled={pending}
            className="pc-btn-primary w-full"
            onClick={() => void handleCreate()}
          >
            {pending ? 'Creating…' : 'Create private room'}
          </button>
        </section>
      ) : null}

      {mode === 'join' ? (
        <section className="pc-card p-5 space-y-4">
          <label htmlFor="join-room-code" className="block text-sm font-semibold">
            Six-character room code
            <input
              ref={joinInputRef}
              id="join-room-code"
              type="text"
              className="pc-input mt-1 uppercase tracking-widest font-bold"
              maxLength={6}
              placeholder="X7KM92"
              value={roomCodeInput}
              onChange={(e) =>
                setRoomCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
              }
            />
          </label>

          <label htmlFor="join-room-pin" className="block text-sm font-semibold">
            PIN (optional, only if required by host)
            <input
              id="join-room-pin"
              type="text"
              className="pc-input mt-1"
              inputMode="numeric"
              maxLength={6}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
            />
          </label>

          <button
            type="button"
            disabled={pending}
            className="pc-btn-primary w-full"
            onClick={() => void handleJoin()}
          >
            {pending ? 'Joining…' : 'Join room'}
          </button>
        </section>
      ) : null}
    </div>
  );
}
