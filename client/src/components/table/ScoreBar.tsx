import { WIND_CH, type PlayerView } from '@mahjong/shared';
import { cx } from '../../lib/cx';
import { useI18n } from '../../lib/i18n';

export const seatWind = (view: PlayerView, seat: number) => (seat - view.dealer + 4) % 4;

export function InfoLine({ view }: { view: PlayerView }) {
  const { t, windName } = useI18n();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-muted [&_b]:text-ink">
      <span>
        {t('score.hand')} <b>{view.handNo}</b> · {t('score.round')} <b>{WIND_CH[view.rw]} {windName(view.rw)}</b> · {t('score.dealer')} <b>{view.seats[view.dealer]?.name}</b>
      </span>
      <span>{t('score.minFan')} <b>{view.minFan}</b></span>
    </div>
  );
}

export function ScoreBar({ view }: { view: PlayerView }) {
  const { t } = useI18n();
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
            {view.scores[i]} {t('common.points')}{i === view.me && ` · ${t('score.you')}`}
          </span>
        </div>
      ))}
    </div>
  );
}
