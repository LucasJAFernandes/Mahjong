import { WIND_CH, type GameVariant, type PlayerView } from '@mahjong/shared';
import { cx } from '../lib/cx';
import { Button } from './Button';
import { Overlay } from './Overlay';
import { Meld, Tile } from './Tile';
import { useI18n } from '../lib/i18n';

interface Props {
  view: PlayerView;
  variant: GameVariant;
  canContinue: boolean;
  matchOver: boolean;
  onNext: () => void;
  onHide: () => void;
  onFinish: () => void;
}

export function ResultModal({ view, variant, canContinue, matchOver, onNext, onHide, onFinish }: Props) {
  const { t, fanName, windName } = useI18n();
  const r = view.result!;
  const name = (i: number) => view.seats[i]?.name ?? '—';
  return (
    <Overlay label={t('result.label')}>
      {r.win ? (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2.5">
            <h2 className="mb-1.5 text-2xl">{r.seat === view.me ? t('result.youWon') : t('result.otherWon', { name: name(r.seat) })}</h2>
            <div className="font-serif text-[clamp(26px,6vw,38px)] font-black text-gold">{r.fan} fan · {r.points} {t('common.points')}</div>
          </div>
          <p className="mb-1.5 text-muted">
            {r.from === null ? (
              t('result.selfDraw')
            ) : (
              <>
                {r.rob ? t('result.robKong') : t('result.discard')}{' '}
                <b className="text-ink">{name(r.from)}</b>.
              </>
            )}
          </p>
          <div className="my-2.5 grid gap-[3px]">
            {r.items.map((item, i) => (
              <div key={i} className="flex justify-between gap-2.5 rounded-lg bg-white/4 px-2.5 py-[5px]">
                <span>{fanName(item.n)}</span>
                <b className="text-gold tabular-nums">+{item.f}</b>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <h2 className="mb-1.5 text-2xl">{t('result.draw')}</h2>
          <p className="my-3 text-muted">{t(variant === 'chinese' ? 'result.mcrDrawDescription' : 'result.drawDescription')}</p>
        </>
      )}

      <div className="my-2 flex flex-col gap-1.5">
        {[0, 1, 2, 3].map((i) => {
          const winner = r.win && r.seat === i;
          return (
            <div key={i} className={cx('flex flex-wrap items-center gap-2 rounded-[10px] px-2 py-1.5 [--tile-w:clamp(15px,3.3vw,24px)]', winner ? 'bg-gold/12 outline outline-gold-dim' : 'bg-black/20')}>
              <span className="w-[92px] flex-none truncate text-xs text-muted">{WIND_CH[(i - view.dealer + 4) % 4]} {windName((i - view.dealer + 4) % 4)} · {name(i)}</span>
              <div className="flex min-w-0 flex-wrap gap-px">
                {view.melds[i]!.map((m, k) => <Meld key={`m${k}`} meld={m} className="mr-1.5" />)}
                {(view.hands[i] ?? []).map((t, k) => (
                  <Tile key={k} face={t} className="animate-flip" style={{ animationDelay: `${k * 28}ms` }} />
                ))}
                {winner && r.win && (
                  <Tile face={r.wt} className="ml-2 animate-flip [&>svg]:drop-shadow-[0_0_8px_var(--color-gold)]" style={{ animationDelay: '420ms' }} />
                )}
                {view.flowers[i]!.map((t) => <Tile key={`f${t}`} face={t} className="brightness-55" />)}
              </div>
            </div>
          );
        })}
      </div>

      <div className="my-2.5 grid grid-cols-4 gap-1.5">
        {r.pay.map((p, i) => (
          <div key={i} className="min-w-0 rounded-[10px] bg-white/5 p-2 text-center tabular-nums">
            <span className="block truncate text-[11.5px] text-muted">{name(i)}</span>
            <b className={p > 0 ? 'text-pos' : p < 0 ? 'text-neg' : ''}>{p > 0 ? `+${p}` : p}</b>
            <span className="block truncate text-[11.5px] text-muted">{view.scores[i]} {t('common.points')}</span>
          </div>
        ))}
      </div>

      {matchOver && <p className="my-2 text-gold">{t('result.matchOver')}</p>}
      <div className="flex flex-wrap items-center gap-2">
        {canContinue && <Button variant="primary" onClick={onNext}>{t('result.next')}</Button>}
        <Button onClick={onHide}>{t('result.showTable')}</Button>
        {(matchOver || canContinue) && <Button onClick={onFinish}>{t('result.finish')}</Button>}
        {!matchOver && !canContinue && <span className="text-muted">{t('result.waiting')}</span>}
      </div>
    </Overlay>
  );
}
