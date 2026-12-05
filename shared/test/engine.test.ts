import { afterEach, describe, expect, test, vi } from 'vitest';
import { createGame, scoreHand, viewFor, waitsOf, type GameState, type WinContext } from '../src';

const ctx: WinContext = {
  seatWind: 0, rw: 0, selfDraw: false, flowers: [],
  lastTile: false, kongDraw: false, robKong: false,
};

describe('pontuação', () => {
  test('um só naipe puro com todas as sequências', () => {
    const hand = [0, 1, 2, 3, 4, 5, 6, 7, 8, 1, 2, 3, 4, 4];
    const r = scoreHand(hand, [], ctx)!;
    expect(r.items.map((i) => i.n)).toContain('Um só naipe (puro)');
    expect(r.fan).toBeGreaterThanOrEqual(9);
  });

  test('treze órfãos vale o limite', () => {
    const r = scoreHand([0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33, 33], [], ctx)!;
    expect(r.fan).toBe(13);
    expect(r.points).toBe(384);
  });

  test('mão incompleta não pontua', () => {
    expect(scoreHand([0, 0, 1, 3, 5, 7, 9, 11, 13, 15, 27, 28, 29, 30], [], ctx)).toBeNull();
  });

  test('esperas de uma mão a uma peça', () => {
    expect(waitsOf([0, 1, 2, 9, 10, 11, 18, 19, 20, 27, 27, 3, 4], 0)).toEqual([2, 5]);
  });
});

const allTiles = (G: GameState) =>
  G.wall.length +
  G.hands.flat().length +
  (G.drawn == null ? 0 : 1) +
  G.melds.flat().reduce((n, m) => n + m.tiles.length, 0) +
  G.flowers.flat().length +
  G.discards.flat().length +
  (G.result?.win && G.result.rob ? 1 : 0); // a peça roubada está na mão vencedora

describe('partidas completas', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test('4 bots jogam várias mãos sem perder peças nem pontos', async () => {
    vi.useFakeTimers();
    const game = createGame();
    game.setSeats(['a', 'b', 'c', 'd'].map((name) => ({ name, bot: true })));
    game.startMatch();
    for (let hand = 0; hand < 25; hand++) {
      for (let step = 0; game.state.phase !== 'end' && step < 3000; step++) {
        await vi.advanceTimersToNextTimerAsync();
        expect(allTiles(game.state)).toBe(144);
      }
      expect(game.state.phase).toBe('end');
      expect(game.state.scores.reduce((a, b) => a + b)).toBe(4000);
      vi.clearAllTimers();
      game.nextHand();
    }
    game.destroy();
  });

  test('jogadas fora de vez ou inválidas são ignoradas', () => {
    vi.useFakeTimers();
    const game = createGame();
    game.setSeats(['a', 'b', 'c', 'd'].map((name) => ({ name, bot: false })));
    game.startMatch();
    const before = JSON.stringify(game.state);
    game.act(1, { k: 'disc', t: game.state.hands[1]![0]! });
    game.act(0, { k: 'disc', t: 99 });
    game.act(0, { k: 'pass' });
    game.act(2, { k: 'claim', o: { t: 'hu', fan: 13 } });
    game.act(0, null as never);
    expect(JSON.stringify(game.state)).toBe(before);
    game.destroy();
  });
});

describe('vista de cada jogador', () => {
  test('não revela o muro nem as mãos dos outros', () => {
    vi.useFakeTimers();
    const game = createGame();
    game.setSeats(['a', 'b', 'c', 'd'].map((name) => ({ name, bot: false })));
    game.startMatch();
    const view = viewFor(game.state, 2);
    expect(view.hands[2]).toEqual(game.state.hands[2]);
    expect([view.hands[0], view.hands[1], view.hands[3]]).toEqual([null, null, null]);
    expect(view.drawn).toBeNull(); // a vez é do lugar 0
    expect(view.topts).toEqual([]);
    expect(view).not.toHaveProperty('wall');
    expect(viewFor(game.state, -1).hands).toEqual([null, null, null, null]);
    expect(viewFor(game.state, 0).drawn).toBe(game.state.drawn);
    game.destroy();
    vi.useRealTimers();
  });
});
