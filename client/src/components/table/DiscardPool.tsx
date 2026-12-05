import { WIND_CH, type PlayerView, type Tile as TileId } from '@mahjong/shared';
import { useEffect, useState, type CSSProperties } from 'react';
import { cx } from '../../lib/cx';
import { Tile } from '../Tile';
import { seatWind } from './ScoreBar';

/** De onde "voa" a peça, conforme a posição de quem descarta (eu, direita, cima, esquerda). */
const FLY_FROM = [
  ['0px', '80px'],
  ['90px', '0px'],
  ['0px', '-80px'],
  ['-90px', '0px'],
] as const;

function Discard({ face, animate, last }: { face: TileId; animate: boolean; last: boolean }) {
  // decidido quando a peça aparece, para a animação não se repetir
  const [fresh] = useState(animate);
  return (
    <Tile
      face={face}
      className={cx(
        last && 'rounded-[5px] outline-2 outline-offset-1 outline-gold',
        fresh ? (last ? 'animate-land-last' : 'animate-land') : last && 'animate-last',
      )}
    />
  );
}

export function DiscardPool({ view, seat, bottomSeat }: { view: PlayerView; seat: number; bottomSeat: number }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  const [fx, fy] = FLY_FROM[(seat - bottomSeat + 4) % 4]!;
  const discards = view.discards[seat]!;
  const lastIndex = view.phase !== 'end' && view.last?.seat === seat ? discards.length - 1 : -1;

  return (
    <div
      data-testid={`pool-${seat}`}
      className={cx(
        'min-h-[calc(var(--pool-w)*1.5*2+34px)] min-w-0 rounded-xl border bg-black/20 px-1.5 pt-1.5 pb-2 transition-colors',
        view.turn === seat && view.phase === 'turn' ? 'border-gold/50' : 'border-transparent',
      )}
      style={{ '--fx': fx, '--fy': fy } as CSSProperties}
    >
      <h4 className="mb-1 truncate text-[11px] font-semibold tracking-[.04em] text-muted">
        {WIND_CH[seatWind(view, seat)]} {view.seats[seat]?.name}
      </h4>
      <div className="flex flex-wrap gap-0.5 [--tile-w:var(--pool-w)]">
        {discards.map((t, i) => <Discard key={i} face={t} animate={ready} last={i === lastIndex} />)}
      </div>
    </div>
  );
}
