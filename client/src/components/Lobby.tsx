import { BOT_NAMES, WIND_CH, type TableState } from '@mahjong/shared';
import { cx } from '../lib/cx';
import { inviteLink } from '../lib/env';
import { toast } from '../lib/toast';
import { Button } from './Button';
import { field } from './Home';
import { useI18n } from '../lib/i18n';

interface Props {
  table: TableState;
  onStart: () => void;
  onMinFan: (v: number) => void;
}

const tag = 'rounded-full border border-line px-2 py-0.5 text-[11px] text-muted';

async function copy(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
  } catch {
    toast(text);
  }
}

export function Lobby({ table, onStart, onMinFan }: Props) {
  const { t } = useI18n();
  const { view, code, isHost, seats, spectators } = table;
  const link = inviteLink(code);
  return (
    <div className="grid grid-cols-2 gap-4 max-[760px]:grid-cols-1">
      <section className="rounded-2xl border border-line bg-panel p-[18px]">
        <div className="label-caps">{t('lobby.code')}</div>
        <div className="font-serif text-[clamp(34px,9vw,54px)] leading-none font-black tracking-[.18em] text-gold" data-testid="table-code">{code}</div>
        <p className="my-3 text-[12.5px] text-muted">{t('lobby.instructions')}</p>
        <div className="flex flex-wrap gap-2">
          <Button small onClick={() => copy(code, t('lobby.codeCopied'))}>{t('lobby.copyCode')}</Button>
          {link && <Button small onClick={() => copy(link, t('lobby.inviteCopied'))}>{t('lobby.copyInvite')}</Button>}
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-panel p-[18px]">
        <h3 className="mb-2 text-base">{t('lobby.players')}</h3>
        <div className="grid gap-2">
          {[0, 1, 2, 3].map((i) => {
            const s = seats[i]!;
            return (
              <div key={i} className="flex items-center gap-2.5 rounded-xl border border-line bg-inset px-3 py-2.5">
                <span className="w-7 text-center font-serif text-xl font-black text-gold">{WIND_CH[i]}</span>
                <b className="min-w-0 flex-1 truncate">{s.name}</b>
                {i === view.me && <span className={cx(tag, 'border-gold-dim! text-gold!')}>{t('lobby.you')}</span>}
                {s.host && <span className={tag}>{t('lobby.host')}</span>}
                {s.bot && <span className={tag}>{(BOT_NAMES as readonly string[]).includes(s.name) ? 'bot' : t('lobby.away')}</span>}
              </div>
            );
          })}
        </div>
        {spectators > 0 && <p className="mt-2 text-[12.5px] text-muted">{t('lobby.spectators', { count: spectators })}</p>}
        {isHost ? (
          <>
            {table.variant === 'chinese' ? (
              <p className="mt-3 rounded-[10px] border border-line bg-inset px-3 py-2.5 text-muted">{t('lobby.mcrMinimum')}</p>
            ) : (
              <label className="mt-3 flex flex-col gap-[5px]">
                <span className="label-caps">{t('lobby.minFan')}</span>
                <select className={field} value={view.minFan} onChange={(e) => onMinFan(Number(e.target.value))}>
                  <option value={1}>1 fan</option>
                  <option value={3}>3 fan</option>
                </select>
              </label>
            )}
            <Button variant="primary" className="mt-3" onClick={onStart}>{t('lobby.start')}</Button>
          </>
        ) : (
          <p className="mt-3 text-[12.5px] text-muted">
            {t('lobby.waiting', { fan: view.minFan })}
          </p>
        )}
      </section>
    </div>
  );
}
