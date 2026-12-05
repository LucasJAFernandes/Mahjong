import { waitsOf, type SeatContext } from './scoring';
import { counts, isDragon, suitOf, type Tile } from './tiles';
import type { ClaimOption, ClaimResponse, Meld } from './types';

export function dominantSuit(hand: readonly Tile[]): number {
  const n = [0, 0, 0];
  for (const t of hand) if (t < 27) n[suitOf(t)]!++;
  let d = 0;
  if (n[1]! > n[d]!) d = 1;
  if (n[2]! > n[d]!) d = 2;
  return d;
}

/** Sugestão de descarte (usada pelos bots e pelas dicas). */
export function suggestDiscard(
  all: readonly Tile[],
  melds: readonly Meld[],
  ctx: SeatContext,
  random?: () => number,
): Tile {
  const c = counts(all);
  const dom = dominantSuit(all);
  const scored: { t: Tile; outs: number; value: number }[] = [];

  for (let t = 0; t < 34; t++) {
    const n = c[t]!;
    if (!n) continue;
    const rest = all.slice();
    rest.splice(rest.indexOf(t), 1);
    let outs = 0;
    for (const x of waitsOf(rest, melds.length)) outs += 4 - c[x]! + (x === t ? 1 : 0);

    let value = 0;
    if (n >= 3) value += 9;
    else if (n === 2) value += 5;
    if (t < 27) {
      const r = t % 9;
      if (r > 0 && c[t - 1]) value += 3;
      if (r < 8 && c[t + 1]) value += 3;
      if (r > 1 && c[t - 2]) value += 1.2;
      if (r < 7 && c[t + 2]) value += 1.2;
      if (suitOf(t) === dom) value += 2.5;
      if (r === 0 || r === 8) value -= 0.8;
    } else {
      value += 0.4;
      if (isDragon(t) || t === 27 + ctx.seatWind || t === 27 + ctx.rw) value += 1.4;
    }
    if (random) value += random() * 0.6;
    scored.push({ t, outs, value });
  }

  scored.sort((a, b) => b.outs - a.outs || a.value - b.value);
  if (scored[0]!.outs > 0) return scored[0]!.t;
  scored.sort((a, b) => a.value - b.value);
  return scored[0]!.t;
}

/** Decisão de um bot quando pode reclamar um descarte. */
export function botClaimChoice(
  options: readonly ClaimOption[],
  tile: Tile,
  hand: readonly Tile[],
  ctx: SeatContext,
  random: () => number,
): ClaimResponse {
  const hu = options.find((o) => o.t === 'hu');
  if (hu) return hu;

  const dom = dominantSuit(hand);
  const valuable = isDragon(tile) || tile === 27 + ctx.seatWind || tile === 27 + ctx.rw;
  const inDom = tile < 27 && suitOf(tile) === dom;
  const kong = options.find((o) => o.t === 'kong');
  const pung = options.find((o) => o.t === 'pung');
  if (pung && (valuable || inDom || random() < 0.3)) {
    if (kong && random() < 0.6) return kong;
    return pung;
  }
  const chows = options.filter((o) => o.t === 'chow');
  if (chows.length && inDom && random() < 0.45) return chows[Math.floor(random() * chows.length)]!;
  return { t: 'pass' };
}
