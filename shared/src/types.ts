import type { Tile } from './tiles';

export type Phase = 'lobby' | 'turn' | 'claim' | 'end';
export type GameVariant = 'hong-kong' | 'chinese';

export interface Seat {
  name: string;
  bot: boolean;
}

export interface Meld {
  k: 'chow' | 'pung' | 'kong' | 'ckong';
  tiles: Tile[];
  open: boolean;
  from?: number;
}

/** O que o jogador da vez pode fazer além de descartar. */
export type TurnOption =
  | { t: 'hu'; fan: number }
  | { t: 'ckong'; tile: Tile }
  | { t: 'akong'; tile: Tile };

/** O que um jogador pode fazer com o descarte de outro. */
export type ClaimOption =
  | { t: 'hu'; fan: number }
  | { t: 'kong' }
  | { t: 'pung' }
  | { t: 'chow'; seq: [Tile, Tile] };

export type ClaimResponse = ClaimOption | { t: 'pass' };

export type Action =
  | { k: 'disc'; t: Tile }
  | { k: 'hu' }
  | { k: 'ckong'; t: Tile }
  | { k: 'akong'; t: Tile }
  | { k: 'pass' }
  | { k: 'claim'; o: ClaimOption };

export interface FanItem {
  n: string;
  f: number;
}

export interface Score {
  fan: number;
  /** Fan que conta para o mínimo de vitória (MCR exclui flores). */
  minimumFan?: number;
  items: FanItem[];
  points: number;
}

export type HandResult =
  | {
    win: true;
    seat: number;
    from: number | null;
    wt: Tile;
    fan: number;
    items: FanItem[];
    points: number;
    pay: number[];
    rob: boolean;
  }
  | { win: false; pay: number[] };

export interface Claim {
  id: number;
  tile: Tile;
  from: number;
  opts: Record<number, ClaimOption[]>;
  res: Record<number, ClaimResponse>;
  /** true quando se está a "roubar o kong" */
  rob: boolean;
  until: number;
}

export interface Banner {
  id: number;
  seat: number;
  text: string;
}

export interface GameState {
  variant: GameVariant;
  phase: Phase;
  matchOver: boolean;
  seats: Seat[];
  scores: number[];
  dealer: number;
  /** vento da ronda (0 = Leste) */
  rw: number;
  handNo: number;
  minFan: number;
  wall: Tile[];
  hands: Tile[][];
  melds: Meld[][];
  flowers: Tile[][];
  discards: Tile[][];
  turn: number;
  drawn: Tile | null;
  /** aumenta sempre que se tira uma peça (serve para animar) */
  drawSeq: number;
  topts: TurnOption[];
  last: { seat: number; tile: Tile } | null;
  claim: Claim | null;
  banner: Banner | null;
  result: HandResult | null;
  kongDraw: boolean;
  v: number;
  hid: number;
  dice: [number, number];
}
