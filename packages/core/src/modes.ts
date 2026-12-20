export type GameModeId =
  | 'snakes-and-ladders'
  | 'ludo'
  | 'cards-classic'
  | 'cards-extreme'
  | 'truth-or-dare'
  | 'chess';

export type PlayTransportMode = 'offline' | 'online' | 'lan';
export type GameAvailability = 'available' | 'planned';
export type ComputerPolicy = 'none' | 'auto-roll' | 'difficulty' | 'bounded-engine';

export interface GameRulesSummary {
  readonly objective: string;
  readonly yourTurn: string;
  readonly specialCases: string;
  readonly howToWin: string;
}

export interface GameModeMeta {
  readonly id: GameModeId;
  readonly name: string;
  readonly shortName: string;
  readonly availability: GameAvailability;
  readonly minPlayers: number;
  readonly maxPlayers: number;
  readonly playersLabel: string;
  readonly supportedTransports: readonly PlayTransportMode[];
  readonly computerPolicy: ComputerPolicy;
  readonly supportsComputers: boolean;
  readonly summary: string;
  readonly rules: GameRulesSummary;
  readonly setupPath: string;
  readonly roomCreatePath: string;
  readonly requiredOfflineAssets: readonly string[];
}

export const GAME_MODES: readonly GameModeMeta[] = [
  {
    id: 'snakes-and-ladders',
    name: 'Snakes and Ladders',
    shortName: 'Snakes',
    availability: 'available',
    minPlayers: 2,
    maxPlayers: 4,
    playersLabel: '2–4 players',
    supportedTransports: ['offline', 'online', 'lan'],
    computerPolicy: 'auto-roll',
    supportsComputers: true,
    summary: 'Classic 10×10 race with ladders, snakes, exact finish and optional extra turn on 6.',
    rules: {
      objective: 'Move your symbol token from square 0 to square 100 before everyone else.',
      yourTurn: 'Roll the die once. Your token advances the rolled number of squares.',
      specialCases:
        'Landing on a ladder base climbs up; landing on a snake head slides down (e.g. 97 + 2 → 99 → 11). Rolling 6 grants an extra turn when enabled. Overshooting 100 leaves you in place.',
      howToWin: 'Land on square 100 by exact roll.',
    },
    setupPath: '/play-offline?game=snakes-and-ladders',
    roomCreatePath: '/rooms/create?game=snakes-and-ladders',
    requiredOfflineAssets: ['index.html', 'manifest.webmanifest'],
  },
  {
    id: 'truth-or-dare',
    name: 'Truth or Dare',
    shortName: 'Party',
    availability: 'available',
    minPlayers: 2,
    maxPlayers: 8,
    playersLabel: '2–8 humans',
    supportedTransports: ['offline', 'online', 'lan'],
    computerPolicy: 'none',
    supportsComputers: false,
    summary: '240 original prompts with private comfort limits and zero-penalty voluntary skips.',
    rules: {
      objective: 'Share fun, thoughtful or challenging prompts comfortably with your group.',
      yourTurn: 'Choose Truth or Dare, then complete, replace or skip the prompt.',
      specialCases:
        'Skipping never incurs a penalty. Sensitive limits intersect privately without revealing who set them. No answers are saved or uploaded.',
      howToWin: 'Complete the chosen number of rounds or finish anytime as a group.',
    },
    setupPath: '/play-offline?game=truth-or-dare',
    roomCreatePath: '/rooms/create?game=truth-or-dare',
    requiredOfflineAssets: ['index.html', 'manifest.webmanifest'],
  },
  {
    id: 'ludo',
    name: 'Ludo',
    shortName: 'Ludo',
    availability: 'available',
    minPlayers: 2,
    maxPlayers: 4,
    playersLabel: '2–4 players',
    supportedTransports: ['offline', 'online', 'lan'],
    computerPolicy: 'difficulty',
    supportsComputers: true,
    summary: 'Four-route 52-square circuit with safe stars, captures and bonus turns.',
    rules: {
      objective: 'Bring your tokens around the outer circuit and into your home stretch first.',
      yourTurn: 'Roll the die, then pick a highlighted legal token to move.',
      specialCases:
        'Roll 6 to release a token from your yard. Only a third consecutive 6 is cancelled (earlier moves stay). Landing on an exposed opponent outside safe squares captures them and earns a bonus roll.',
      howToWin: 'Finish the required number of tokens (4 in Standard, 1 in Quick).',
    },
    setupPath: '/play-offline?game=ludo',
    roomCreatePath: '/rooms/create?game=ludo',
    requiredOfflineAssets: ['index.html', 'manifest.webmanifest'],
  },
  {
    id: 'cards-classic',
    name: 'Prism Cards (Classic)',
    shortName: 'Prism Classic',
    availability: 'available',
    minPlayers: 2,
    maxPlayers: 6,
    playersLabel: '2–6 players',
    supportedTransports: ['offline', 'online', 'lan'],
    computerPolicy: 'difficulty',
    supportsComputers: true,
    summary: 'Original colour-and-symbol shedding game with private hands and bluff challenges.',
    rules: {
      objective: 'Empty your hand before other players.',
      yourTurn: 'Play one card matching the active colour, symbol or a Prism wild, or draw one card.',
      specialCases:
        'Hold skips the next turn, Flip reverses direction, Draw 2 adds cards, and Prism +4 supports casual bluff challenges. Call Last Card with one card left.',
      howToWin: 'Play your final card and resolve any pending challenge or penalty.',
    },
    setupPath: '/play-offline?game=cards-classic',
    roomCreatePath: '/rooms/create?game=cards-classic',
    requiredOfflineAssets: ['index.html', 'manifest.webmanifest'],
  },
  {
    id: 'cards-extreme',
    name: 'Prism Surge (Extreme)',
    shortName: 'Prism Surge',
    availability: 'available',
    minPlayers: 2,
    maxPlayers: 6,
    playersLabel: '2–6 players',
    supportedTransports: ['offline', 'online', 'lan'],
    computerPolicy: 'difficulty',
    supportsComputers: true,
    summary: 'High-stakes Prism variant with escalating draw stacks, colour purge and elimination.',
    rules: {
      objective: 'Empty your hand or remain the last surviving player.',
      yourTurn: 'Play a legal matching or stacking card, or draw the required penalty.',
      specialCases:
        'Draw penalties stack when matched with an equal or higher draw card. Purge removes matching colours from your hand. Reaching 25+ cards eliminates a seat.',
      howToWin: 'Empty your hand or be the last seat remaining.',
    },
    setupPath: '/play-offline?game=cards-extreme',
    roomCreatePath: '/rooms/create?game=cards-extreme',
    requiredOfflineAssets: ['index.html', 'manifest.webmanifest'],
  },
  {
    id: 'chess',
    name: 'Chess',
    shortName: 'Chess',
    availability: 'available',
    minPlayers: 2,
    maxPlayers: 2,
    playersLabel: '2 players',
    supportedTransports: ['offline', 'online', 'lan'],
    computerPolicy: 'bounded-engine',
    supportsComputers: true,
    summary: 'Full legal move validation, clocks, PGN history, castling, en passant and draw claims.',
    rules: {
      objective: 'Checkmate the opponent king.',
      yourTurn: 'Select a piece, then choose a highlighted legal destination square (click, tap or keyboard).',
      specialCases:
        'Supports castling, en passant, promotion, claimable threefold repetition (automatic fivefold), and claimable 50-move rule (automatic 75-move). Timeout draws if opponent lacks mating material.',
      howToWin: 'Deliver checkmate, opponent resigns, or flag expires with mating material.',
    },
    setupPath: '/play-offline?game=chess',
    roomCreatePath: '/rooms/create?game=chess',
    requiredOfflineAssets: ['index.html', 'manifest.webmanifest'],
  },
] as const;

export const AVAILABLE_GAME_MODES = GAME_MODES.filter((mode) => mode.availability === 'available');

export function getGameModeMeta(id: GameModeId): GameModeMeta | undefined {
  return GAME_MODES.find((mode) => mode.id === id);
}

export function getValidSeatCounts(id: GameModeId): number[] {
  const meta = getGameModeMeta(id);
  if (!meta) return [];
  const counts: number[] = [];
  for (let n = meta.minPlayers; n <= meta.maxPlayers; n += 1) {
    counts.push(n);
  }
  return counts;
}
