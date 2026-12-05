/**
 * Peças: 0–8 caracteres, 9–17 círculos, 18–26 bambus,
 * 27–30 ventos, 31–33 dragões, 34–37 flores, 38–41 estações.
 */
export type Tile = number;

export const WIND_CH = ['東', '南', '西', '北'] as const;
export const WIND_PT = ['Leste', 'Sul', 'Oeste', 'Norte'] as const;

export const isFlower = (t: Tile) => t >= 34;
export const isHonor = (t: Tile) => t >= 27 && t < 34;
export const isWind = (t: Tile) => t >= 27 && t < 31;
export const isDragon = (t: Tile) => t >= 31 && t < 34;
export const suitOf = (t: Tile) => (t < 27 ? Math.floor(t / 9) : 3);
export const isOrphan = (t: Tile) => isHonor(t) || (t < 27 && (t % 9 === 0 || t % 9 === 8));
export const isValidTile = (t: unknown): t is Tile =>
  typeof t === 'number' && Number.isInteger(t) && t >= 0 && t < 42;

export const sortTiles = (tiles: Tile[]) => tiles.sort((a, b) => a - b);

/** Muro completo (144 peças) já baralhado. */
export function newWall(random: () => number = Math.random): Tile[] {
  const wall: Tile[] = [];
  for (let t = 0; t < 34; t++) for (let k = 0; k < 4; k++) wall.push(t);
  for (let t = 34; t < 42; t++) wall.push(t);
  for (let i = wall.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [wall[i], wall[j]] = [wall[j]!, wall[i]!];
  }
  return wall;
}

/** Contagem de cada tipo de peça (sem flores). */
export function counts(tiles: readonly Tile[]): number[] {
  const c = new Array<number>(34).fill(0);
  for (const t of tiles) if (t < 34) c[t]!++;
  return c;
}

export function tileName(t: Tile): string {
  if (t < 9) return `${t + 1} de caracteres`;
  if (t < 18) return `${t - 8} de círculos`;
  if (t < 27) return `${t - 17} de bambu`;
  if (t < 31) return `Vento ${WIND_PT[t - 27]}`;
  if (t < 34) return ['Dragão vermelho', 'Dragão verde', 'Dragão branco'][t - 31]!;
  return t < 38 ? `Flor ${t - 33}` : `Estação ${t - 37}`;
}
