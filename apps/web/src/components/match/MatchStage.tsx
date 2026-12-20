import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Maximize2,
  Menu,
  Minimize2,
  RotateCcw,
  Volume2,
  VolumeX,
  WifiOff,
  X,
  LogOut,
  BookOpen,
} from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore.js';

export type MatchTheme = 'emerald' | 'copper' | 'lacquer' | 'study' | 'jungle' | 'lounge';

interface MatchStageProps {
  title: string;
  subtitle?: string;
  theme: MatchTheme;
  rulesHint?: string;
  onRematch?: () => void;
  onLeave: () => void;
  children: ReactNode;
}

const THEME_BG: Record<MatchTheme, string> = {
  emerald: 'radial-gradient(ellipse at 50% 25%, #163029 0%, #091214 70%, #05080D 100%)',
  copper: 'radial-gradient(ellipse at 50% 25%, #2A1015 0%, #10090E 70%, #070509 100%)',
  lacquer: 'radial-gradient(ellipse at 50% 40%, #10203D 0%, #071022 75%, #040812 100%)',
  study: 'radial-gradient(ellipse at 20% 20%, #1F2421 0%, #111518 65%, #090C0F 100%)',
  jungle: 'radial-gradient(ellipse at 15% 25%, #133629 0%, #0A1D18 65%, #06110E 100%)',
  lounge: 'radial-gradient(ellipse at 50% 20%, #2B1740 0%, #110B20 65%, #07050E 100%)',
};

export function MatchStage({
  title,
  subtitle,
  theme,
  rulesHint,
  onRematch,
  onLeave,
  children,
}: MatchStageProps) {
  const connection = useAppStore((s) => s.connection);
  const effectsEnabled = useAppStore((s) => s.profile.effectsEnabled);
  const toggleSetting = useAppStore((s) => s.toggleSetting);

  const [menuOpen, setMenuOpen] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMenuOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Fullscreen unavailable or rejected — play continues seamlessly
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col overflow-hidden text-slate-50"
      style={{
        height: '100dvh',
        background: THEME_BG[theme],
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        paddingLeft: 'env(safe-area-inset-left, 0px)',
        paddingRight: 'env(safe-area-inset-right, 0px)',
      }}
    >
      {/* Compact top match HUD */}
      <header className="flex shrink-0 items-center justify-between gap-2 px-3 py-2 sm:px-4">
        <div className="flex items-center gap-2 min-w-0">
          <button
            ref={menuBtnRef}
            type="button"
            aria-label="Open match menu"
            onClick={() => setMenuOpen(true)}
            className="pc-touch-target inline-flex items-center justify-center rounded-full border border-white/20 bg-black/45 px-2.5 text-slate-50 backdrop-blur cursor-pointer hover:bg-black/65"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="min-w-0 rounded-full border border-white/15 bg-black/40 px-3.5 py-1.5 backdrop-blur">
            <h1 className="truncate text-sm font-extrabold tracking-tight sm:text-base leading-tight">
              {title}
            </h1>
            {subtitle ? (
              <p className="truncate text-[10px] text-slate-300 leading-tight">{subtitle}</p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {connection === 'offline' ? (
            <span
              className="inline-flex items-center gap-1 rounded-full border border-amber-400/60 bg-amber-950/75 px-2.5 py-1 text-[11px] font-bold text-amber-200"
              role="status"
            >
              <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Offline</span>
            </span>
          ) : null}
          <button
            type="button"
            aria-label={effectsEnabled ? 'Mute sound effects' : 'Unmute sound effects'}
            onClick={() => void toggleSetting('effectsEnabled')}
            className="pc-touch-target inline-flex items-center justify-center rounded-full border border-white/20 bg-black/45 px-2.5 text-slate-50 backdrop-blur cursor-pointer hover:bg-black/65"
          >
            {effectsEnabled ? (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            onClick={() => void toggleFullscreen()}
            className="pc-touch-target hidden sm:inline-flex items-center justify-center rounded-full border border-white/20 bg-black/45 px-2.5 text-slate-50 backdrop-blur cursor-pointer hover:bg-black/65"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Main playable surface fills 80–90% of viewport */}
      <main className="relative flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden px-2 pb-2 sm:px-4 sm:pb-3">
        {children}
      </main>

      {/* Match menu overlay */}
      {menuOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-start justify-start bg-black/65 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Match menu"
        >
          <div className="w-full max-w-xs rounded-2xl border border-white/20 bg-[#0F172A] p-5 text-slate-50 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold">{title}</h2>
              <button
                ref={closeBtnRef}
                type="button"
                aria-label="Close match menu"
                onClick={() => {
                  setMenuOpen(false);
                  menuBtnRef.current?.focus();
                }}
                className="pc-touch-target inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/10 px-2 text-slate-50 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {rulesHint ? (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowRules((v) => !v)}
                  className="pc-touch-target flex w-full items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-semibold text-slate-50 cursor-pointer hover:bg-white/10"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  {showRules ? 'Hide quick rules' : 'Quick rules'}
                </button>
                {showRules ? (
                  <p className="rounded-xl bg-black/35 p-3 text-xs leading-relaxed text-slate-200">
                    {rulesHint}
                  </p>
                ) : null}
              </div>
            ) : null}

            {onRematch ? (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onRematch();
                }}
                className="pc-touch-target flex w-full items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-semibold text-slate-50 cursor-pointer hover:bg-white/10"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Rematch
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onLeave();
              }}
              className="pc-touch-target flex w-full items-center gap-2 rounded-xl border border-rose-400/50 bg-rose-950/60 px-3 py-2 text-sm font-semibold text-rose-100 cursor-pointer hover:bg-rose-900/70"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Leave match
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
