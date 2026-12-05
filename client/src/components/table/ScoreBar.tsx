import { WIND_CH, WIND_PT, type PlayerView } from '@mahjong/shared';
import { cx } from '../../lib/cx';

export const seatWind = (view: PlayerView, seat: number) => (seat - view.dealer + 4) % 4;

export function InfoLine({ view }: { view: PlayerView }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-muted [&_b]:text-ink">
      <span>
        Mão <b>{view.handNo}</b> · Ronda de <b>{WIND_CH[view.rw]} {WIND_PT[view.rw]}</b> · Banqueiro <b>{view.seats[view.dealer]?.name}</b>
      </span>
      <span>Fan mínimo <b>{view.minFan}</b></span>
    </div>
  );
}

export function ScoreBar({ view }: { view: PlayerView }) {
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {view.seats.map((s, i) => (
        <div
          key={i}
          className={cx(
            'flex min-w-0 flex-col gap-px rounded-[10px] border px-2.5 py-1.5 transition-[border-color,box-shadow,background-color] max-[560px]:px-[7px] max-[560px]:py-[5px]',
            view.turn === i && view.phase !== 'end'
              ? 'border-gold bg-panel-2 shadow-[0_0_0_1px_var(--color-gold),0_0_18px_rgb(227_187_85/.28)]'
              : 'border-line bg-panel',
          )}
        >
          <b className="truncate text-[13px]">
            <span className="mr-1 font-serif font-black text-gold">{WIND_CH[seatWind(view, i)]}</span>
            {s.name}
            {i === view.dealer && ' · 庄'}
          </b>
          <span className="text-xs text-muted tabular-nums">
            {view.scores[i]} pts{i === view.me && ' · tu'}
          </span>
        </div>
      ))}
    </div>
  );
}
