export type AvatarId = 'circle' | 'triangle' | 'diamond' | 'square' | 'hexagon' | 'star';

export interface AvatarDefinition {
  readonly id: AvatarId;
  readonly label: string;
  readonly symbol: string;
  readonly accentHex: string;
  readonly description: string;
}

export const AVATAR_DEFINITIONS: readonly AvatarDefinition[] = [
  {
    id: 'circle',
    label: 'Ring',
    symbol: '○',
    accentHex: '#8B5CF6',
    description: 'Open circle marker',
  },
  {
    id: 'triangle',
    label: 'Peak',
    symbol: '△',
    accentHex: '#38BDF8',
    description: 'Upward triangle marker',
  },
  {
    id: 'diamond',
    label: 'Kite',
    symbol: '◇',
    accentHex: '#34D399',
    description: 'Diamond marker',
  },
  {
    id: 'square',
    label: 'Block',
    symbol: '□',
    accentHex: '#FBBF24',
    description: 'Square marker',
  },
  {
    id: 'hexagon',
    label: 'Hex',
    symbol: '⬡',
    accentHex: '#FB7185',
    description: 'Six-sided marker',
  },
  {
    id: 'star',
    label: 'Spark',
    symbol: '☆',
    accentHex: '#C084FC',
    description: 'Five-point star marker',
  },
] as const;

export function getAvatarDefinition(id: AvatarId): AvatarDefinition {
  const found = AVATAR_DEFINITIONS.find((avatar) => avatar.id === id);
  if (found) return found;
  return {
    id: 'circle',
    label: 'Ring',
    symbol: '○',
    accentHex: '#8B5CF6',
    description: 'Open circle marker',
  };
}
