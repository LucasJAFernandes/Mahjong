import { counts, isDragon, isHonor, isOrphan, isWind, suitOf, type Tile } from './tiles';
import type { FanItem, Meld, Score } from './types';
import { scoreMcrHand } from './mcrScoring';
import type { GameVariant } from './types';

/** Pontos por número de fans (0 a 13). */
export const POINTS = [1, 2, 4, 8, 16, 24, 32, 48, 64, 96, 128, 192, 256, 384] as const;
export const MAX_FAN = 13;
/** Peças reservadas no fim do muro. */
export const DEAD_WALL = 14;

const ORPHANS = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];

/** Tabela mostrada nas regras: [nome, fans, descrição]. */
export const FANS: ReadonlyArray<readonly [string, number, string]> = [
  ['Todas sequências', 1, '4 sequências e um par que não vale pontos (nem dragão, nem vento do lugar/ronda)'],
  ['Mão fechada', 1, 'Nenhuma peça roubada (kong fechado conta como fechado)'],
  ['Auto-tirada', 1, 'Ganhas com uma peça que tiraste do muro'],
  ['Sem flores', 1, 'Não tens nenhuma flor/estação'],
  ['Flor do teu lugar', 1, 'Por cada flor ou estação com o número do teu vento (Leste=1, Sul=2, Oeste=3, Norte=4)'],
  ['Quatro flores / estações', 2, 'As 4 flores ou as 4 estações'],
  ['Trio de dragões', 1, 'Por cada trio ou kong de dragões'],
  ['Vento do teu lugar', 1, 'Trio ou kong do vento do teu lugar'],
  ['Vento da ronda', 1, 'Trio ou kong do vento da ronda'],
  ['Peça de substituição do kong', 1, 'Ganhas com a peça tirada depois de um kong'],
  ['Roubar o kong', 1, 'Ganhas com a peça que alguém usa para fazer kong'],
  ['Última peça do muro', 1, 'Auto-tirada com a última peça disponível'],
  ['Todos trios', 3, '4 trios/kongs e um par'],
  ['Um só naipe com honras', 3, 'Um naipe numerado mais ventos/dragões'],
  ['Três dragões pequenos', 5, '2 trios de dragões e par do terceiro'],
  ['Quatro ventos pequenos', 6, '3 trios de ventos e par do quarto'],
  ['Um só naipe (puro)', 7, 'Apenas um naipe, sem honras'],
  ['Três dragões grandes', 8, 'Trios dos 3 dragões'],
  ['Só pontas e honras', 10, 'Só 1, 9, ventos e dragões'],
  ['Só honras', 10, 'Só ventos e dragões'],
  ['Treze órfãos', 13, '1 e 9 de cada naipe, 4 ventos, 3 dragões e uma repetida'],
  ['Quatro ventos grandes', 13, 'Trios dos 4 ventos'],
];

export interface SeatContext {
  seatWind: number;
  rw: number;
}

export interface WinContext extends SeatContext {
  winningTile?: Tile;
  selfDraw: boolean;
  flowers: Tile[];
  lastTile: boolean;
  kongDraw: boolean;
  robKong: boolean;
}

type TileSet = ['p' | 'c', Tile];
interface Decomposition {
  pair: Tile;
  sets: TileSet[];
}

function findSets(c: number[], i: number, acc: TileSet[], out: TileSet[][]) {
  while (i < 34 && c[i] === 0) i++;
  if (i >= 34) {
    out.push(acc.slice());
    return;
  }
  if (c[i]! >= 3) {
    c[i]! -= 3;
    acc.push(['p', i]);
    findSets(c, i, acc, out);
    acc.pop();
    c[i]! += 3;
  }
  if (i < 27 && i % 9 <= 6 && c[i + 1]! > 0 && c[i + 2]! > 0) {
    c[i]!--;
    c[i + 1]!--;
    c[i + 2]!--;
    acc.push(['c', i]);
    findSets(c, i, acc, out);
    acc.pop();
    c[i]!++;
    c[i + 1]!++;
    c[i + 2]!++;
  }
}

function decompose(c: number[]): Decomposition[] {
  const result: Decomposition[] = [];
  for (let pair = 0; pair < 34; pair++) {
    if (c[pair]! < 2) continue;
    c[pair]! -= 2;
    const found: TileSet[][] = [];
    findSets(c, 0, [], found);
    for (const sets of found) result.push({ pair, sets });
    c[pair]! += 2;
  }
  return result;
}

/** Todas as formas de ler a mão como vencedora, ou null se não ganha. */
export function winDecomps(tiles: readonly Tile[], meldCount: number) {
  if (tiles.length !== 3 * (4 - meldCount) + 2) return null;
  const c = counts(tiles);
  let orphan = false;
  if (meldCount === 0) {
    const hasAll = ORPHANS.every((o) => c[o]! > 0);
    const hasPair = ORPHANS.some((o) => c[o] === 2);
    orphan = hasAll && hasPair && tiles.every(isOrphan);
  }
  const ds = decompose(c);
  if (!orphan && ds.length === 0) return null;
  return { orphan, ds };
}

function itemsFor(d: Decomposition, melds: readonly Meld[], ctx: WinContext): FanItem[] {
  const sets: TileSet[] = [
    ...melds.map((m): TileSet => (m.k === 'chow' ? ['c', Math.min(...m.tiles)] : ['p', m.tiles[0]!])),
    ...d.sets,
  ];
  const all: Tile[] = [];
  for (const [kind, t] of sets) {
    if (kind === 'p') all.push(t);
    else all.push(t, t + 1, t + 2);
  }
  all.push(d.pair);

  const items: FanItem[] = [];
  const add = (n: string, f: number) => items.push({ n, f });
  const honors = all.filter(isHonor).length;
  const suits = new Set(all.filter((t) => t < 27).map(suitOf)).size;
  const allPungs = sets.every((s) => s[0] === 'p');
  const allChows = sets.every((s) => s[0] === 'c');

  if (honors === all.length) add('Só honras', 10);
  else if (all.every(isOrphan)) add('Só pontas e honras', 10);
  if (suits === 1 && honors === 0) add('Um só naipe (puro)', 7);
  else if (suits === 1 && honors > 0) add('Um só naipe com honras', 3);
  if (allPungs) add('Todos trios', 3);

  const pungs = sets.filter((s) => s[0] === 'p').map((s) => s[1]);
  const dragons = pungs.filter(isDragon).length;
  const winds = pungs.filter(isWind).length;
  if (dragons === 3) add('Três dragões grandes', 8);
  else if (dragons === 2 && isDragon(d.pair)) add('Três dragões pequenos', 5);
  else if (dragons > 0) add('Trio de dragões' + (dragons > 1 ? ` ×${dragons}` : ''), dragons);

  if (winds === 4) add('Quatro ventos grandes', 13);
  else if (winds === 3 && isWind(d.pair)) add('Quatro ventos pequenos', 6);
  else {
    for (const t of pungs) {
      if (t === 27 + ctx.seatWind) add('Vento do teu lugar', 1);
      if (t === 27 + ctx.rw) add('Vento da ronda', 1);
    }
  }

  const valuablePair = isDragon(d.pair) || d.pair === 27 + ctx.seatWind || d.pair === 27 + ctx.rw;
  if (allChows && !valuablePair) add('Todas sequências', 1);
  return items;
}

function finish(base: FanItem[], melds: readonly Meld[], ctx: WinContext): Score {
  const items = base.slice();
  const add = (n: string, f: number) => items.push({ n, f });
  if (!melds.some((m) => m.open)) add('Mão fechada', 1);
  if (ctx.selfDraw) add('Auto-tirada', 1);
  if (ctx.kongDraw && ctx.selfDraw) add('Peça de substituição do kong', 1);
  if (ctx.robKong) add('Roubar o kong', 1);
  if (ctx.lastTile && ctx.selfDraw) add('Última peça do muro', 1);

  const fl = ctx.flowers;
  const match = fl.filter((t) => (t - 34) % 4 === ctx.seatWind).length;
  if (match) add('Flor do teu lugar' + (match > 1 ? ` ×${match}` : ''), match);
  for (const start of [34, 38]) {
    if ([0, 1, 2, 3].every((i) => fl.includes(start + i))) {
      add(start === 34 ? 'Quatro flores' : 'Quatro estações', 2);
    }
  }
  if (fl.length === 0) add('Sem flores', 1);

  const fan = Math.min(MAX_FAN, items.reduce((sum, i) => sum + i.f, 0));
  return { fan, items, points: POINTS[fan]! };
}

/** Melhor pontuação possível para a mão (inclui a peça vencedora), ou null. */
export function scoreHand(tiles: readonly Tile[], melds: readonly Meld[], ctx: WinContext, variant: GameVariant = 'hong-kong'): Score | null {
  if (variant === 'chinese') return scoreMcrHand(tiles, melds, ctx);
  const w = winDecomps(tiles, melds.length);
  if (!w) return null;
  let best: Score | null = w.orphan ? finish([{ n: 'Treze órfãos', f: 13 }], melds, ctx) : null;
  for (const d of w.ds) {
    const r = finish(itemsFor(d, melds, ctx), melds, ctx);
    if (!best || r.fan > best.fan) best = r;
  }
  return best;
}

/** Peças que completariam uma mão a que falta uma peça. */
export function waitsOf(tiles: readonly Tile[], meldCount: number): Tile[] {
  const c = counts(tiles);
  const out: Tile[] = [];
  for (let t = 0; t < 34; t++) {
    if (c[t]! >= 4) continue;
    if (winDecomps([...tiles, t], meldCount)) out.push(t);
  }
  return out;
}
