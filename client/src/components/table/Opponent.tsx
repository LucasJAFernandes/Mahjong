import { WIND_CH, type PlayerView } from '@mahjong/shared';
import { cx } from '../../lib/cx';
import { Meld, Tile } from '../Tile';
import { seatWind } from './ScoreBar';

interface Props {
  view: PlayerView;
  seat: number;
  position: 'top' | 'left' | 'right';
}

const AREA = { top: '[grid-area:top]', left: 'justify-center [grid-area:left]', right: 'justify-center [grid-area:right]' };

export function Opponent({ view, seat, position }: Props) {
  const side = position !== 'top';
  const revealed = view.phase === 'end' ? view.hands[seat] : null;
  const drawing = view.hasDrawn && view.turn === seat;
  const backTile = side
    ? 'mb-[calc(var(--opp-w)*-.95)] last:mb-0'
    : 'mr-[calc(var(--opp-w)*-.12)]';

  return (
    <div className={cx('flex min-w-0 flex-col items-center gap-1.5', AREA[position])}>
      <div
        className={cx(
          'flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 transition-all',
          side && 'max-[560px]:px-[7px]',
          view.turn === seat && view.phase !== 'end'
            ? 'border-gold bg-black/45 shadow-[0_0_16px_rgb(227_187_85/.4)]'
            : 'border-transparent bg-black/28',
        )}
      >
        <span className="font-serif font-black text-gold">{WIND_CH[seatWind(view, seat)]}</span>
        <b className={cx('min-w-0 truncate text-[12.5px]', side && 'max-[560px]:hidden')}>{view.seats[seat]?.name}</b>
        {seat === view.dealer && <span className="rounded bg-lacquer px-1 font-serif text-[11px] font-black text-white">庄</span>}
      </div>

      <div
        className={cx(
          'flex',
          side
            ? 'flex-col items-center pb-[calc(var(--opp-w)*.2)] [--tile-w:calc(var(--opp-w)*.9)]'
            : 'min-h-[calc(var(--opp-w)*1.45)] justify-center [--tile-w:var(--opp-w)]',
        )}
      >
        {revealed
          ? revealed.map((t, i) => <Tile key={i} face={t} className={backTile} />)
          : Array.from({ length: view.handCounts[seat] ?? 0 }, (_, i) => <Tile key={i} face="back" className={backTile} />)}
        {!revealed && drawing && (
          <>
            <span className="w-[calc(var(--opp-w)*.5)]" />
            <Tile face="back" className={backTile} />
          </>
        )}
      </div>

      <div className={cx('flex flex-wrap justify-center gap-1 [--tile-w:calc(var(--opp-w)*.95)]', side && 'flex-col items-center')}>
        {view.melds[seat]!.map((m, i) => <Meld key={i} meld={m} className="rounded-md bg-black/20 p-0.5" />)}
      </div>

      {view.flowers[seat]!.length > 0 && (
        <div className="flex flex-wrap justify-center gap-0.5 [--tile-w:calc(var(--opp-w)*.8)]">
          {view.flowers[seat]!.map((t) => <Tile key={t} face={t} className="opacity-95" />)}
        </div>
      )}
    </div>
  );
}
