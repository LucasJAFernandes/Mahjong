import { BOT_NAMES, createGame, viewFor, type Action, type Game, type PlayerView } from '@mahjong/shared';
import { useCallback, useEffect, useRef, useState } from 'react';

/** Jogo contra 3 bots: corre todo no aparelho, sem internet. */
export function useSoloGame() {
  const game = useRef<Game | null>(null);
  const [view, setView] = useState<PlayerView | null>(null);

  const stop = useCallback(() => {
    game.current?.destroy();
    game.current = null;
    setView(null);
  }, []);

  const start = useCallback((name: string, minFan: number) => {
    game.current?.destroy();
    const next = createGame({ onChange: () => setView(viewFor(next.state, 0)) });
    game.current = next;
    next.state.minFan = minFan;
    next.state.seats = [{ name, bot: false }, ...BOT_NAMES.slice(0, 3).map((n) => ({ name: n, bot: true }))];
    next.startMatch();
  }, []);

  useEffect(() => () => game.current?.destroy(), []);

  const send = useCallback((action: Action) => game.current?.act(0, action), []);
  const nextHand = useCallback(() => game.current?.nextHand(), []);

  return { view, start, stop, send, nextHand };
}
