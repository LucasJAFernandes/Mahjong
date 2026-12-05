import { suggestDiscard, waitsOf, type Action, type PlayerView, type Tile as TileId } from '@mahjong/shared';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { Meld, Tile, TileArt } from '../Tile';
import { ActionBar } from './ActionBar';
import { seatWind } from './ScoreBar';
import { useI18n } from '../../lib/i18n';

interface Props {
  view: PlayerView;
  seat: number;
  hints: boolean;
  resultHidden: boolean;
  onShowResult: () => void;
  send: (action: Action) => void;
}

/** índice na mão, ou 'd' para a peça acabada de tirar */
type Pick = number | 'd';

interface HandTileProps {
  face: TileId;
  label: string;
  selected: boolean;
  hint: boolean;
  className?: string;
  delay?: number;
  onClick: () => void;
}

function HandTile({ face, label, selected, hint, className, delay, onClick }: HandTileProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      data-hint={hint || undefined}
      onClick={onClick}
      style={delay === undefined ? undefined : { animationDelay: `${delay}ms` }}
      className={cx(
        'tile mx-[.5px] border-0 bg-transparent p-0',
        selected
          ? '-translate-y-4 [&>svg]:[filter:drop-shadow(0_8px_6px_rgb(0_0_0/.45))_drop-shadow(0_0_7px_rgb(227_187_85/.8))]'
          : 'hover:-translate-y-1.5',
        hint &&
        "after:absolute after:-top-[9px] after:left-1/2 after:size-2 after:-translate-x-1/2 after:rounded-full after:bg-gold after:shadow-[0_0_10px_var(--color-gold)] after:content-['']",
        className,
      )}
    >
      <TileArt face={face} />
    </button>
  );
}

function Waits({ children, tiles }: { children: ReactNode; tiles: TileId[] }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-[10px] bg-black/25 px-2.5 py-[5px] text-[12.5px] text-soft [--tile-w:20px]">
      {children}
      {tiles.map((t) => <Tile key={t} face={t} />)}
    </div>
  );
}

export function MyArea({ view, seat, hints, resultHidden, onShowResult, send }: Props) {
  const { t, tileName } = useI18n();
  const playing = view.me >= 0;
  const myTurn = playing && view.phase === 'turn' && view.turn === view.me;
  const hand = view.hands[seat];
  const drawn = myTurn ? view.drawn : null;
  const melds = view.melds[seat]!;

  // a escolha só vale para a jogada em que foi feita
  const moveKey = `${view.drawSeq}:${view.turn}:${view.handCounts[seat]}`;
  const [choice, setChoice] = useState<{ key: string; pick: Pick } | null>(null);
  const selected = myTurn && choice?.key === moveKey ? choice.pick : null;

  const [dealing, setDealing] = useState(
    () => view.discards.every((d) => !d.length) && view.melds.every((m) => !m.length),
  );
  useEffect(() => {
    const timer = setTimeout(() => setDealing(false), 1200);
    return () => clearTimeout(timer);
  }, []);

  const tileAt = (pick: Pick) => (pick === 'd' ? drawn : hand?.[pick]);

  function discard() {
    if (selected === null) return;
    const t = tileAt(selected);
    if (t === null || t === undefined) return;
    setChoice(null);
    send({ k: 'disc', t });
  }

  function tap(pick: Pick) {
    if (!myTurn) return;
    if (selected === pick) discard();
    else setChoice({ key: moveKey, pick });
  }

  const hint = useMemo(() => {
    if (!hints || !myTurn || !hand) return null;
    const all = drawn === null ? hand : [...hand, drawn];
    return suggestDiscard(all, melds, { seatWind: seatWind(view, seat), rw: view.rw });
  }, [view, hints, myTurn, hand, drawn, melds, seat]);
  const hintOnDrawn = hint !== null && hint === drawn;
  const hintIndex = hint !== null && !hintOnDrawn && hand ? hand.indexOf(hint) : -1;

  let waits: ReactNode = null;
  if (hints && playing && hand && view.phase !== 'end') {
    const selectedTile = selected === null ? null : tileAt(selected);
    if (selectedTile !== null && selectedTile !== undefined) {
      const rest = drawn === null ? [...hand] : [...hand, drawn];
      rest.splice(rest.indexOf(selectedTile), 1);
      const outs = waitsOf(rest, melds.length);
      waits = (
        <Waits tiles={outs}>
          {t('area.afterDiscard')} <Tile face={selectedTile} />
          {outs.length ? ` ${t('area.waitingFor')}` : t('area.notReady')}
        </Waits>
      );
    } else if (!myTurn && hand.length === 3 * (4 - melds.length) + 1) {
      const outs = waitsOf(hand, melds.length);
      if (outs.length) waits = <Waits tiles={outs}>{t('area.waitingFor')}</Waits>;
    }
  }

  const seen = new Map<TileId, number>();
  const keyFor = (t: TileId) => {
    const n = (seen.get(t) ?? 0) + 1;
    seen.set(t, n);
    return `${t}-${n}`;
  };

  return (
    <div className="flex min-w-0 flex-col items-center gap-2 [grid-area:me]">
      <div className="flex flex-wrap items-center justify-center gap-1.5 [--tile-w:calc(var(--hand-w)*.78)]">
        {melds.map((m, i) => <Meld key={i} meld={m} className="rounded-md bg-black/20 p-0.5" />)}
        {view.flowers[seat]!.length > 0 && (
          <div className="flex flex-wrap justify-center gap-0.5">
            {view.flowers[seat]!.map((t) => <Tile key={t} face={t} />)}
          </div>
        )}
      </div>

      <div data-testid="my-hand" className="flex max-w-full flex-nowrap items-end justify-center-safe overflow-x-auto overflow-y-hidden px-0.5 pt-[22px] pb-0.5">
        {hand ? (
          hand.map((t, i) => (
            <HandTile
              key={keyFor(t)}
              face={t}
              label={tileName(t)}
              selected={selected === i}
              hint={i === hintIndex}
              className={dealing ? 'animate-deal' : undefined}
              delay={dealing ? i * 38 : undefined}
              onClick={() => tap(i)}
            />
          ))
        ) : (
          // quem assiste não vê a mão
          Array.from({ length: view.handCounts[seat] ?? 0 }, (_, i) => <Tile key={i} face="back" />)
        )}
        {drawn !== null && (
          <HandTile
            key={`drawn-${view.drawSeq}`}
            face={drawn}
            label={t('area.drawnTile', { tile: tileName(drawn) })}
            selected={selected === 'd'}
            hint={hintOnDrawn}
            className="ml-[calc(var(--hand-w)*.45)]! animate-draw"
            onClick={() => tap('d')}
          />
        )}
      </div>

      <div className="flex w-full flex-col items-center gap-2">
        {waits}
        <ActionBar
          view={view}
          myTurn={myTurn}
          hasSelection={selected !== null}
          resultHidden={resultHidden}
          onDiscard={discard}
          onShowResult={onShowResult}
          send={send}
        />
      </div>
    </div>
  );
}
