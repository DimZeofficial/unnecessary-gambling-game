export interface GameEvent {
  id?: number;
  title: string;
  description: string;
  type: 'win' | 'loss' | 'jackpot' | 'disaster' | 'special';
  outcome: {
    multiplier?: number;
    flat?: number;
    percentage?: number;
    effect?: string; // e.g., 'none', 'inverse_universe_3'
  };
  wheelSegmentId?: string;
  creditChange?: number;
}

export interface GameState {
  credits: number;
  betAmount: number;
  gameLog: GameEvent[];
  lastEvent: GameEvent | null;
  specialEffect: {
    type: string;
    duration: number;
  } | null;
  spinCount: number;
}

export enum AppStatus {
  READY = 'ready',
  LOADING = 'loading',
  ANIMATING = 'animating',
  ERROR = 'error',
  GAME_OVER = 'game_over'
}

export type GameMode = 'roller' | 'wheel' | 'mines';