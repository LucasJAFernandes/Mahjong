import type { PlayerView } from '@mahjong/shared';
import { useEffect, useRef } from 'react';
import { confetti } from '../lib/confetti';
import { clack, tone } from '../lib/sound';

const discardCount = (v: PlayerView) => v.discards.reduce((n, d) => n + d.length, 0);

/** Sons e confetes, a partir das diferenças entre o estado anterior e o atual. */
export function useGameEffects(view: PlayerView | null) {
  const previous = useRef<PlayerView | null>(null);

  useEffect(() => {
    const before = previous.current;
    previous.current = view;
    if (!view || view === before || view.phase === 'lobby') return;
    const p = before && before.hid === view.hid ? before : null;

    if (p) {
      if (discardCount(view) > discardCount(p)) clack();
      const banner = view.banner;
      if (banner && banner.id !== p.banner?.id && banner.text !== 'Flor!' && view.phase !== 'end') {
        tone(banner.text === 'Hu!' ? [523, 659, 784] : [440, 587], 0.18);
      }
    }
    if (view.phase === 'end' && view.result?.win && p?.phase !== 'end') {
      const mine = view.result.seat === view.me;
      confetti(mine ? 220 : 90);
      tone(mine ? [523, 659, 784, 1047] : [392, 494, 587], 0.3);
    }
    if (view.phase === 'turn' && view.turn === view.me && (!p || p.turn !== view.turn || p.phase !== 'turn')) {
      tone([660], 0.12, 'sine');
    }
  }, [view]);
}
