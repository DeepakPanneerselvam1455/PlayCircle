import { useEffect, useRef } from 'react';
import { dieFaceUrl } from '../../services/studio-assets.js';

interface DieFaceProps {
  /** Confirmed face (1–6), or null before the first roll has occurred. */
  value: number | null;
  /** Unique event key (e.g. `${matchId}-v${version}`) so only NEW rolls animate once. */
  rollEventKey?: string | null;
  size?: number;
}

const FACE_ANGLES: readonly [number, number][] = [
  [0, 0],     // 1
  [0, -90],   // 2
  [-90, 0],   // 3
  [90, 0],    // 4
  [0, 90],    // 5
  [0, 180],   // 6
];

function faceTransform(rx: number, ry: number, liftPx: number): string {
  return `translateY(${liftPx}px) rotateX(${rx}deg) rotateY(${ry}deg)`;
}

/**
 * 3D tumbling SVG die powered by PlayCircle-Studio dice/1.svg..6.svg.
 * - Shows an explicit unrolled placeholder when `value === null` (never fabricates a 5!).
 * - Animates once strictly when `rollEventKey` changes (respecting prefers-reduced-motion).
 */
export function DieFace({ value, rollEventKey = null, size = 66 }: DieFaceProps) {
  const cubeRef = useRef<HTMLDivElement | null>(null);
  const lastAnimatedKeyRef = useRef<string | null>(null);
  const activeAnimRef = useRef<Animation | null>(null);

  useEffect(() => {
    const cube = cubeRef.current;
    if (!cube || value === null) return;
    if (!Number.isInteger(value) || value < 1 || value > 6) return;

    const [rx, ry] = FACE_ANGLES[value - 1] ?? [0, 0];
    const endTransform = faceTransform(rx, ry, 0);

    // Cancel any previous in-flight tumble cleanly
    activeAnimRef.current?.cancel();
    activeAnimRef.current = null;

    const reducedMotion =
      (typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) ||
      document.documentElement.dataset.reducedMotion === 'true';

    // First hydration or same event key -> snap directly without replaying history
    if (!rollEventKey || lastAnimatedKeyRef.current === rollEventKey || reducedMotion || !cube.animate) {
      cube.style.transform = endTransform;
      lastAnimatedKeyRef.current = rollEventKey;
      return;
    }

    lastAnimatedKeyRef.current = rollEventKey;
    const startTransform = cube.style.transform || faceTransform(0, 0, 0);
    const anim = cube.animate(
      [
        { transform: startTransform },
        { transform: faceTransform(300, 220, -20) },
        { transform: faceTransform(560, 470, -6) },
        { transform: faceTransform(720 + rx, 720 + ry, 0) },
        { transform: faceTransform(720 + rx + 6, 720 + ry, -4) },
        { transform: endTransform },
      ],
      { duration: 790, easing: 'cubic-bezier(.2,.5,.45,1)' },
    );
    activeAnimRef.current = anim;
    cube.style.transform = endTransform;

    return () => {
      anim.cancel();
    };
  }, [value, rollEventKey]);

  if (value === null) {
    return (
      <div
        className="pc-die-unrolled"
        role="img"
        aria-label="Die not rolled yet"
        data-testid="die-unrolled"
      >
        Roll
        <br />
        die
      </div>
    );
  }

  const scale = size / 66;

  return (
    <div
      className="pc-die-stage"
      style={{
        width: `${size}px`,
        height: `${size}px`,
      }}
      role="img"
      aria-label={`Die showing ${value}`}
      data-testid="die-face"
      data-die-value={value}
    >
      <div
        ref={cubeRef}
        className="pc-die"
        style={{
          transformOrigin: 'center center',
          ...(scale !== 1 ? { zoom: scale } : {}),
        }}
      >
        <img src={dieFaceUrl(1)} alt="" aria-hidden="true" />
        <img src={dieFaceUrl(2)} alt="" aria-hidden="true" />
        <img src={dieFaceUrl(3)} alt="" aria-hidden="true" />
        <img src={dieFaceUrl(4)} alt="" aria-hidden="true" />
        <img src={dieFaceUrl(5)} alt="" aria-hidden="true" />
        <img src={dieFaceUrl(6)} alt="" aria-hidden="true" />
      </div>
    </div>
  );
}
