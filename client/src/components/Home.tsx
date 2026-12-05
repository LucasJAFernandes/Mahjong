import { CODE_LENGTH, NICK_MAX, cleanCode } from '@mahjong/shared';
import { useState, type FormEvent } from 'react';
import { ONLINE_AVAILABLE } from '../lib/env';
import { toast } from '../lib/toast';
import { useI18n } from '../lib/i18n';
import { Button } from './Button';
import { Tile } from './Tile';

export const field = 'w-full rounded-[10px] border border-line bg-inset px-3 py-2.5 text-ink';

interface Props {
  nick: string;
  minFan: number;
  initialCode: string;
  variant: 'hong-kong' | 'chinese';
  busy: string | null;
  onNick: (v: string) => void;
  onMinFan: (v: number) => void;
  onVariant: (variant: 'hong-kong' | 'chinese') => void;
  onSolo: () => void;
  onCreate: () => void;
  onJoin: (code: string) => void;
  onCancel: () => void;
}

export function Home(props: Props) {
  const { t } = useI18n();
  const [code, setCode] = useState(props.initialCode);
  const disabled = !!props.busy || !ONLINE_AVAILABLE;

  const join = (e: FormEvent) => {
    e.preventDefault();
    if (code.length !== CODE_LENGTH) return toast(t('home.invalidCode', { length: CODE_LENGTH }));
    props.onJoin(code);
  };

  return (
    <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-stretch gap-[18px] max-[760px]:grid-cols-[minmax(0,1fr)]">
      <section className="relative flex min-h-[300px] flex-col justify-end gap-2.5 overflow-hidden rounded-[18px] border border-white/15 bg-[linear-gradient(160deg,var(--color-felt-light),var(--color-felt-deep))] px-[22px] pt-[26px] pb-[22px]">
        <div aria-hidden="true" className="absolute top-3.5 right-4 flex gap-2.5 [--tile-w:clamp(36px,8vw,58px)]">
          <Tile face={31} className="animate-float" />
          <Tile face={14} className="animate-float [animation-delay:-1.5s]" />
          <Tile face={27} className="animate-float [animation-delay:-3s]" />
        </div>
        <h1 className="text-[clamp(34px,7vw,56px)] leading-[1.02] tracking-[.01em]">Mahjong</h1>
        <div role="group" aria-label={t('variant.groupLabel')} className="flex flex-wrap items-center gap-2 font-serif text-[clamp(25px,5vw,36px)] leading-tight font-black">
          <button type="button" className="rounded-md px-2 text-gold hover:bg-white/10" aria-label={t('variant.previous')} onClick={() => props.onVariant(props.variant === 'hong-kong' ? 'chinese' : 'hong-kong')}>
            <span aria-hidden="true">‹</span>
          </button>
          <span aria-live="polite">{t(props.variant === 'hong-kong' ? 'variant.hongKong' : 'variant.chinese')}</span>
          <button type="button" className="rounded-md px-2 text-gold hover:bg-white/10" aria-label={t('variant.next')} onClick={() => props.onVariant(props.variant === 'hong-kong' ? 'chinese' : 'hong-kong')}>
            <span aria-hidden="true">›</span>
          </button>
        </div>
        <button type="button" disabled className="w-fit cursor-not-allowed rounded-md border border-white/15 px-2 py-1 text-[12px] text-muted opacity-70">
          {t('variant.japaneseSoon')}
        </button>
        <p className="max-w-[46ch] text-[#cfe0d4]">
          {t('home.description')}
        </p>
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-panel p-[18px]">
        <label className="flex flex-col gap-[5px]">
          <span className="label-caps">{t('home.playerName')}</span>
          <input className={field} type="text" maxLength={NICK_MAX} autoComplete="off" placeholder={t('home.nameExample')} value={props.nick} onChange={(e) => props.onNick(e.target.value)} />
        </label>
        {props.variant === 'chinese' ? (
          <p className="rounded-[10px] border border-line bg-inset px-3 py-2.5 text-muted">{t('home.mcrMinimum')}</p>
        ) : (
          <label className="flex flex-col gap-[5px]">
            <span className="label-caps">{t('home.minFan')}</span>
            <select className={field} value={props.minFan} onChange={(e) => props.onMinFan(Number(e.target.value))}>
              <option value={1}>{t('home.oneFan')}</option>
              <option value={3}>{t('home.threeFan')}</option>
            </select>
          </label>
        )}
        <Button variant="primary" onClick={props.onSolo}>{t('home.solo')}</Button>
        <div className="my-0.5 h-px bg-line" />
        <Button variant="gold" disabled={disabled} onClick={props.onCreate}>{t('home.create')}</Button>
        <form className="flex flex-wrap items-center gap-2" onSubmit={join}>
          <input
            className={`${field} min-w-[120px] flex-1 text-center tracking-[.35em] uppercase`}
            type="text"
            maxLength={CODE_LENGTH}
            autoComplete="off"
            placeholder={t('home.codePlaceholder')}
            aria-label={t('home.codeLabel')}
            value={code}
            onChange={(e) => setCode(cleanCode(e.target.value))}
          />
          <Button type="submit" disabled={disabled}>{t('home.join')}</Button>
        </form>
        {props.busy ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-gold" role="status">
            <span>{props.busy}</span>
            <Button small onClick={props.onCancel}>{t('home.cancel')}</Button>
          </div>
        ) : (
          <p className="my-3 text-[12.5px] text-muted">
            {ONLINE_AVAILABLE
              ? t('home.onlineInfo')
              : t('home.offlineInfo')}
          </p>
        )}
      </section>
    </div>
  );
}
