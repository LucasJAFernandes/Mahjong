import { Button } from './Button';
import { useI18n, type Locale } from '../lib/i18n';

interface Props {
  inGame: boolean;
  hints: boolean;
  sound: boolean;
  onRules: () => void;
  onHints: () => void;
  onSound: () => void;
  onLeave: () => void;
}

export function TopBar({ inGame, hints, sound, onRules, onHints, onSound, onLeave }: Props) {
  const { locale, setLocale, languageLabels, t } = useI18n();
  return (
    <header className="flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5 font-serif text-xl font-black tracking-[.02em]">
        <span aria-hidden="true" className="grid h-[34px] w-[30px] place-items-center rounded-md bg-ivory text-lg text-lacquer shadow-[0_3px_0_var(--color-jade)]">
          麻
        </span>
        <span>Mahjong Mesa</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <label className="sr-only" htmlFor="language-select">{t('top.language')}</label>
        <select
          id="language-select"
          aria-label={t('top.language')}
          className="rounded-lg border border-line bg-panel-2 px-2 py-1 text-[12.5px] font-semibold text-ink"
          value={locale}
          onChange={(event) => setLocale(event.target.value as Locale)}
        >
          <option value="pt">{languageLabels.pt}</option>
          <option value="en">{languageLabels.en}</option>
          <option value="zh-CN" disabled>{languageLabels.zh}</option>
        </select>
        <Button small onClick={onRules}>{t('top.rules')}</Button>
        {inGame && (
          <Button small variant={hints ? 'active' : 'default'} aria-pressed={hints} onClick={onHints}>
            {hints ? t('top.hintsOn') : t('top.hintsOff')}
          </Button>
        )}
        <Button small variant={sound ? 'active' : 'default'} aria-pressed={sound} onClick={onSound}>
          {sound ? t('top.soundOn') : t('top.soundOff')}
        </Button>
        {inGame && <Button small onClick={onLeave}>{t('top.leave')}</Button>}
      </div>
    </header>
  );
}
