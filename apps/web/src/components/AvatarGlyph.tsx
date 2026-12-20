import { getAvatarDefinition, type AvatarId } from '@playcircle/core';

interface AvatarGlyphProps {
  avatar: AvatarId;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export function AvatarGlyph({ avatar, size = 'md', showLabel = false }: AvatarGlyphProps) {
  const def = getAvatarDefinition(avatar);
  const dimensions =
    size === 'sm' ? 'h-9 w-9 text-base' : size === 'lg' ? 'h-14 w-14 text-2xl' : 'h-11 w-11 text-lg';

  return (
    <span className="inline-flex items-center gap-2">
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-full border-2 font-bold ${dimensions}`}
        style={{
          borderColor: def.accentHex,
          backgroundColor: 'var(--pc-bg)',
          color: 'var(--pc-text)',
        }}
        role="img"
        aria-label={`${def.label} avatar (${def.description})`}
      >
        <span aria-hidden="true">{def.symbol}</span>
      </span>
      {showLabel ? (
        <span className="text-sm font-medium" style={{ color: 'var(--pc-text)' }}>
          {def.label}
        </span>
      ) : null}
    </span>
  );
}
