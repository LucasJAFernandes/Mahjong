import { FANS, MCR_FANS, POINTS, type GameVariant } from '@mahjong/shared';
import { useEffect, useState, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { useI18n } from '../lib/i18n';
import { Button } from './Button';
import { Overlay } from './Overlay';
import { Tiles } from './Tile';

const TABS = [
  ['play', 'rules.tab.play'],
  ['tiles', 'rules.tab.tiles'],
  ['fans', 'rules.tab.fans'],
  ['tips', 'rules.tab.tips'],
] as const;

type Tab = (typeof TABS)[number][0];

function Section({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <>
      <h3 className="mt-3.5 mb-1 text-[17px] text-gold">{title}</h3>
      {children}
    </>
  );
}

const text = 'text-[#d4e2d8] [&_li]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-1 [&_ul]:list-disc [&_ul]:pl-5';
const cell = 'border-b border-line px-2 py-[5px] text-left align-top';
const num = `${cell} font-bold whitespace-nowrap text-gold tabular-nums`;

function range(from: number, to: number) {
  return Array.from({ length: to - from }, (_, i) => from + i);
}

function TileGrid({ from, to }: { from: number; to: number }) {
  return (
    <div className="my-1.5 flex flex-wrap gap-0.5 [--tile-w:clamp(18px,4vw,27px)]">
      <Tiles faces={range(from, to)} />
    </div>
  );
}

function HowToPlay() {
  const { t } = useI18n();
  return (
    <>
      <Section title={t('rules.objective.title')}><p>{t('rules.objective.body')}</p></Section>
      <Section title={t('rules.setup.title')}><p>{t('rules.setup.body')}</p></Section>
      <Section title={t('rules.turn.title')}>
        <ol><li>{t('rules.turn.1')}</li><li>{t('rules.turn.2')}</li><li>{t('rules.turn.3')}</li></ol>
      </Section>
      <Section title={t('rules.claim.title')}>
        <p>{t('rules.claim.intro')}</p>
        <ul>
          <li>{t('rules.claim.hu')}</li>
          <li>{t('rules.claim.pung')}</li>
          <li>{t('rules.claim.chow')}</li>
        </ul>
        <p>{t('rules.claim.order')}</p>
      </Section>
      <Section title={t('rules.kongs.title')}><p>{t('rules.kongs.body')}</p></Section>
      <Section title={t('rules.win.title')}><p>{t('rules.win.body')}</p></Section>
      <Section title={t('rules.end.title')}><p>{t('rules.end.body')}</p></Section>
      <Section title={t('rules.payments.title')}><p>{t('rules.payments.body')}</p></Section>
      <Section title={t('rules.glossary.title')}><p>{t('rules.glossary.body')}</p></Section>
    </>
  );
}

function Pieces() {
  const { t } = useI18n();
  return (
    <>
      <Section title={t('rules.tiles.characters')}><TileGrid from={0} to={9} /></Section>
      <Section title={t('rules.tiles.circles')}><TileGrid from={9} to={18} /></Section>
      <Section title={t('rules.tiles.bamboo')}><TileGrid from={18} to={27} /></Section>
      <Section title={t('rules.tiles.winds')}>
        <p>{t('rules.tiles.windsBody')}</p>
        <TileGrid from={27} to={31} />
      </Section>
      <Section title={t('rules.tiles.dragons')}>
        <p>{t('rules.tiles.dragonsBody')}</p>
        <TileGrid from={31} to={34} />
      </Section>
      <Section title={t('rules.tiles.flowers')}>
        <p>{t('rules.tiles.flowersBody')}</p>
        <TileGrid from={34} to={42} />
      </Section>
    </>
  );
}

function Fans({ variant }: { variant: GameVariant }) {
  const { t, fanName, fanDescription } = useI18n();
  const rows = variant === 'chinese'
    ? MCR_FANS.map(({ name, fan }) => [name, fan, ''] as const)
    : FANS;
  return (
    <>
      <Section title={t('rules.fans.title')}>
        <table className="w-full border-collapse text-[13px]">
          <tbody>
            {rows.map(([name, fan, description], index) => (
              <tr key={index}>
                <td className={num}>{fan} fan</td>
                <td className={cell}><b>{fanName(name)}</b>{description && <><br /><span className="text-muted">{fanDescription(description)}</span></>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-[12.5px] text-muted">{t(variant === 'chinese' ? 'rules.mcr.patterns' : 'rules.fans.summary')}</p>
      </Section>
      {variant !== 'chinese' && <Section title={t('rules.points.title')}>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13px]">
            <tbody>
              <tr>{POINTS.map((_, i) => <th key={i} className={num}>{i}</th>)}</tr>
              <tr>{POINTS.map((p, i) => <td key={i} className={cell}>{p}</td>)}</tr>
            </tbody>
          </table>
        </div>
        <p className="text-[12.5px] text-muted">{t('rules.points.caption')}</p>
      </Section>}
    </>
  );
}

function Tips() {
  const { t } = useI18n();
  return (
    <>
      <Section title={t('rules.tips.firstGame')}>
        <ul>
          <li>{t('rules.tips.1')}</li><li>{t('rules.tips.2')}</li><li>{t('rules.tips.3')}</li><li>{t('rules.tips.4')}</li><li>{t('rules.tips.5')}</li>
        </ul>
      </Section>
      <Section title={t('rules.tips.tableHelp')}>
        <ul>
          <li>{t('rules.tips.6')}</li><li>{t('rules.tips.7')}</li><li>{t('rules.tips.8')}</li><li>{t('rules.tips.9')}</li>
        </ul>
      </Section>
    </>
  );
}

function McrRules() {
  const { t } = useI18n();
  return (
    <>
      <Section title={t('rules.mcr.title')}>
        <p>{t('rules.mcr.intro')}</p>
        <p>{t('rules.mcr.minimum')}</p>
        <p>{t('rules.mcr.patterns')}</p>
      </Section>
      <Section title={t('rules.payments.title')}><p>{t('rules.mcr.payments')}</p></Section>
    </>
  );
}

export function RulesModal({ onClose, variant }: { onClose: () => void; variant: GameVariant }) {
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>('play');
  const body = tab === 'play'
    ? variant === 'chinese' ? <McrRules /> : <HowToPlay />
    : tab === 'tiles'
      ? <Pieces />
      : tab === 'fans'
        ? <Fans variant={variant} />
        : <Tips />;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <Overlay label={t('rules.label')} onDismiss={onClose} className={text}>
      <div className="flex flex-wrap items-baseline justify-between gap-2.5">
        <h2 className="mb-1.5 text-2xl text-ink">{t('rules.label')}</h2>
        <Button small onClick={onClose}>{t('rules.close')}</Button>
      </div>
      <div className="mt-2 mb-3 flex flex-wrap gap-1.5">
        {TABS.map(([id, labelKey]) => (
          <Button key={id} small className={cx('text-ink', tab === id && 'text-gold!')} variant={tab === id ? 'active' : 'default'} onClick={() => setTab(id)}>
            {t(labelKey)}
          </Button>
        ))}
      </div>
      {body}
    </Overlay>
  );
}
