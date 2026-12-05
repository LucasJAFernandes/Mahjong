import { WIND_CH, type PlayerView } from '@mahjong/shared';
import { cx } from '../lib/cx';
import { Button } from './Button';
import { Overlay } from './Overlay';
import { Meld, Tile } from './Tile';

interface Props {
  view: PlayerView;
  canContinue: boolean;
  onNext: () => void;
  onHide: () => void;
  onFinish: () => void;
}

export function ResultModal({ view, canContinue, onNext, onHide, onFinish }: Props) {
  const r = view.result!;
  const name = (i: number) => view.seats[i]?.name ?? '—';
  return (
    <Overlay label="Resultado da mão">
      {r.win ? (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2.5">
            <h2 className="mb-1.5 text-2xl">{r.seat === view.me ? 'Ganhaste!' : `${name(r.seat)} ganhou!`}</h2>
            <div className="font-serif text-[clamp(26px,6vw,38px)] font-black text-gold">{r.fan} fan · {r.points} pts</div>
          </div>
          <p className="mb-1.5 text-muted">
            {r.from === null ? (
              'Por auto-tirada.'
            ) : (
              <>
                {r.rob ? 'Roubou o kong de ' : 'Com o descarte de '}
                <b className="text-ink">{name(r.from)}</b>.
              </>
            )}
          </p>
          <div className="my-2.5 grid gap-[3px]">
            {r.items.map((item, i) => (
              <div key={i} className="flex justify-between gap-2.5 rounded-lg bg-white/4 px-2.5 py-[5px]">
                <span>{item.n}</span>
                <b className="text-gold tabular-nums">+{item.f}</b>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <h2 className="mb-1.5 text-2xl">Mão empatada</h2>
          <p className="my-3 text-muted">O muro acabou sem ninguém ganhar. O banqueiro mantém-se.</p>
        </>
      )}

      <div className="my-2 flex flex-col gap-1.5">
        {[0, 1, 2, 3].map((i) => {
          const winner = r.win && r.seat === i;
          return (
            <div key={i} className={cx('flex flex-wrap items-center gap-2 rounded-[10px] px-2 py-1.5 [--tile-w:clamp(15px,3.3vw,24px)]', winner ? 'bg-gold/12 outline outline-gold-dim' : 'bg-black/20')}>
              <span className="w-[92px] flex-none truncate text-xs text-muted">{WIND_CH[(i - view.dealer + 4) % 4]} {name(i)}</span>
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
            <span className="block truncate text-[11.5px] text-muted">{view.scores[i]} pts</span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {canContinue && <Button variant="primary" onClick={onNext}>Próxima mão</Button>}
        <Button onClick={onHide}>Ver mesa</Button>
        {canContinue ? <Button onClick={onFinish}>Terminar jogo</Button> : <span className="text-muted">À espera de que o anfitrião continue…</span>}
      </div>
    </Overlay>
  );
}
