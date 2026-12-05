import type { PlayerView } from '@mahjong/shared';
import { cx } from '../../lib/cx';
import { useI18n } from '../../lib/i18n';

const LIVE = 40;
const DEAD = 7;

export function WallBar({ view }: { view: PlayerView }) {
  const { locale, t } = useI18n();
  const on = Math.min(LIVE, Math.ceil(view.liveWall / 2));
  const opening = view.discards.every((d) => d.length === 0);
  return (
    <div className="flex items-center gap-2.5 rounded-xl bg-black/22 px-2.5 py-1.5 max-[560px]:flex-wrap max-[560px]:gap-1.5 max-[560px]:px-2 max-[560px]:py-[5px]">
      <small className="text-xs whitespace-nowrap text-muted">
        {t('wall.label')} <b className="tabular-nums">{view.liveWall}</b>
      </small>
      <div aria-hidden="true" className="flex h-3.5 flex-1 items-end gap-px max-[560px]:order-3 max-[560px]:basis-full">
        {Array.from({ length: LIVE + DEAD }, (_, i) => (
          <i
            key={i}
            className={cx(
              'flex-1 rounded-[1px] transition-[opacity,height] duration-400',
              i >= LIVE ? 'h-full bg-gold-dim opacity-90' : i >= on ? 'h-[35%] bg-jade opacity-12' : 'h-full bg-jade opacity-90',
            )}
          />
        ))}
      </div>
      {opening && (
        <span className="flex gap-1" aria-label={t('wall.dice', { dice: view.dice.join(locale === 'pt' ? ' e ' : ' and ') })}>
          {view.dice.map((d, i) => (
            <span
              key={i}
              className="grid size-5 animate-roll place-items-center rounded-[5px] bg-ivory text-xs font-bold text-[#1b1b1b] shadow-[0_2px_0_#b9ac86]"
              style={{ animationDelay: `${i * 0.12}s` }}
            >
              {d}
            </span>
          ))}
        </span>
      )}
    </div>
  );
}
