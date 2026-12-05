import type { Action, ClaimOption, PlayerView, Tile as TileId } from '@mahjong/shared';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { Button } from '../Button';
import { Tile } from '../Tile';
import { useI18n } from '../../lib/i18n';

interface Props {
  view: PlayerView;
  myTurn: boolean;
  hasSelection: boolean;
  resultHidden: boolean;
  onDiscard: () => void;
  onShowResult: () => void;
  send: (action: Action) => void;
}

function Bar({ children }: { children?: ReactNode }) {
  return <div className="flex min-h-[42px] flex-wrap items-center justify-center gap-2">{children}</div>;
}

const Message = ({ children }: { children: ReactNode }) => <span className="text-center text-[13px] text-soft">{children}</span>;

const Mini = ({ faces }: { faces: TileId[] }) =>
  faces.map((t, i) => <Tile key={i} face={t} className="ml-[3px] inline-block align-middle [--tile-w:20px]" />);

function ClaimTimer({ remaining, total }: { remaining: number; total: number }) {
  const [start] = useState(() => ({ ms: remaining, from: Math.min(1, remaining / total) }));
  return (
    <div className="h-1 w-[min(320px,80%)] overflow-hidden rounded bg-black/35">
      <i className="block h-full origin-left bg-gold" style={{ '--from': start.from, animation: `shrink ${start.ms}ms linear forwards` } as CSSProperties} />
    </div>
  );
}

function claimLabel(option: ClaimOption, tile: TileId): ReactNode {
  switch (option.t) {
    case 'hu':
      return `Hu! · ${option.fan} fan`;
    case 'kong':
      return <>Kong <Mini faces={[tile]} /></>;
    case 'pung':
      return <>Pung <Mini faces={[tile, tile, tile]} /></>;
    case 'chow':
      return <>Chow <Mini faces={[...option.seq, tile].sort((a, b) => a - b)} /></>;
  }
}

export function ActionBar({ view, myTurn, hasSelection, resultHidden, onDiscard, onShowResult, send }: Props) {
  const { t } = useI18n();
  const name = (i: number) => view.seats[i]?.name;

  if (view.phase === 'end') {
    return <Bar>{resultHidden && <Button variant="gold" onClick={onShowResult}>{t('action.showResult')}</Button>}</Bar>;
  }
  if (view.me < 0) {
    return <Bar><Message>{t('action.spectating')}</Message></Bar>;
  }

  if (myTurn) {
    return (
      <Bar>
        {view.topts.map((o) =>
          o.t === 'hu' ? (
            <Button key="hu" variant="primary" onClick={() => send({ k: 'hu' })}>Hu! · {o.fan} fan</Button>
          ) : (
            <Button key={o.t + o.tile} onClick={() => send({ k: o.t, t: o.tile })}>
              {o.t === 'ckong' ? 'Kong fechado' : 'Kong'} <Mini faces={[o.tile]} />
            </Button>
          ),
        )}
        {hasSelection && <Button variant="gold" onClick={onDiscard}>{t('action.discard')}</Button>}
        <Message>
          {hasSelection
            ? t('action.selectAgain')
            : view.drawn === null
              ? t('action.chooseDiscard')
              : t('action.yourTurn')}
        </Message>
      </Bar>
    );
  }

  const claim = view.claim;
  if (view.phase === 'claim' && claim) {
    if (claim.options && !claim.answered) {
      return (
        <>
          <Bar>
            {claim.options.map((o, i) => (
              <Button key={i} variant={o.t === 'hu' ? 'primary' : 'default'} onClick={() => send({ k: 'claim', o })}>
                {claimLabel(o, claim.tile)}
              </Button>
            ))}
            <Button onClick={() => send({ k: 'pass' })}>{t('action.pass')}</Button>
          </Bar>
          <ClaimTimer key={claim.id} remaining={claim.remaining} total={claim.total} />
        </>
      );
    }
    return (
      <Bar>
        <Message>
          {claim.options
            ? t('action.waitingPlayers')
            : claim.rob
              ? t('action.robKong', { name: name(claim.from) ?? '' })
              : t('action.discarded', { name: name(claim.from) ?? '' })}
        </Message>
      </Bar>
    );
  }

  return <Bar><Message>{t('action.turn', { name: name(view.turn) ?? '' })}</Message></Bar>;
}
