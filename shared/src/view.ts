import { CLAIM_MS } from './engine';
import { DEAD_WALL } from './scoring';
import type { Tile } from './tiles';
import type { Banner, ClaimOption, GameState, HandResult, Meld, Phase, Seat, TurnOption } from './types';

/** Aquilo que um jogador pode ver. Nunca inclui o muro nem mãos alheias. */
export interface PlayerView {
  /** lugar de quem vê; -1 = está apenas a assistir */
  me: number;
  phase: Phase;
  matchOver: boolean;
  v: number;
  hid: number;
  handNo: number;
  rw: number;
  dealer: number;
  minFan: number;
  seats: Seat[];
  scores: number[];
  /** peças que ainda se podem tirar */
  liveWall: number;
  /** null = escondida */
  hands: (Tile[] | null)[];
  handCounts: number[];
  /** o jogador da vez tem uma peça acabada de tirar */
  hasDrawn: boolean;
  /** só preenchido na tua vez */
  drawn: Tile | null;
  drawSeq: number;
  topts: TurnOption[];
  melds: Meld[][];
  flowers: Tile[][];
  discards: Tile[][];
  turn: number;
  last: { seat: number; tile: Tile } | null;
  claim: {
    id: number;
    tile: Tile;
    from: number;
    rob: boolean;
    remaining: number;
    total: number;
    /** as TUAS opções (null se não podes reclamar) */
    options: ClaimOption[] | null;
    answered: boolean;
  } | null;
  banner: Banner | null;
  result: HandResult | null;
  dice: [number, number];
}

/** Cria uma cópia do estado filtrada para o lugar `me`. */
export function viewFor(G: GameState, me: number, claimMs: number = CLAIM_MS): PlayerView {
  const reveal = G.phase === 'end';
  const myTurn = G.phase === 'turn' && G.turn === me;
  const c = G.claim;
  return structuredClone<PlayerView>({
    me,
    phase: G.phase,
    matchOver: G.matchOver,
    v: G.v,
    hid: G.hid,
    handNo: G.handNo,
    rw: G.rw,
    dealer: G.dealer,
    minFan: G.minFan,
    seats: G.seats.map((s) => ({ name: s.name, bot: s.bot })),
    scores: G.scores,
    liveWall: Math.max(0, G.wall.length - DEAD_WALL),
    hands: G.hands.map((h, i) => (reveal || i === me ? h : null)),
    handCounts: G.hands.map((h) => h.length),
    hasDrawn: G.phase === 'turn' && G.drawn != null,
    drawn: myTurn ? G.drawn : null,
    drawSeq: G.drawSeq,
    topts: myTurn ? G.topts : [],
    melds: G.melds,
    flowers: G.flowers,
    discards: G.discards,
    turn: G.turn,
    last: G.last,
    claim: c
      ? {
        id: c.id,
        tile: c.tile,
        from: c.from,
        rob: c.rob,
        remaining: Math.max(0, c.until - Date.now()),
        total: claimMs,
        options: c.opts[me] ?? null,
        answered: c.res[me] !== undefined,
      }
      : null,
    banner: G.banner,
    result: G.result,
    dice: G.dice,
  });
}
