import type { Action, ClaimOption, PlayerView, Tile as TileId } from '@mahjong/shared';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { Button } from '../Button';
import { Tile } from '../Tile';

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
  const name = (i: number) => view.seats[i]?.name;

  if (view.phase === 'end') {
    return <Bar>{resultHidden && <Button variant="gold" onClick={onShowResult}>Ver resultado</Button>}</Bar>;
  }
  if (view.me < 0) {
    return <Bar><Message>Estás a ver a partida. Entras na próxima mão se houver lugar.</Message></Bar>;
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
        {hasSelection && <Button variant="gold" onClick={onDiscard}>Descartar</Button>}
        <Message>
          {hasSelection
            ? 'Toca outra vez na peça para a descartar.'
            : view.drawn === null
              ? 'Escolhe uma peça para descartar.'
              : 'A tua vez: toca numa peça para a escolher.'}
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
            <Button onClick={() => send({ k: 'pass' })}>Passar</Button>
          </Bar>
          <ClaimTimer key={claim.id} remaining={claim.remaining} total={claim.total} />
        </>
      );
    }
    return (
      <Bar>
        <Message>
          {claim.options
            ? 'A aguardar os outros jogadores…'
            : claim.rob
              ? `Kong de ${name(claim.from)}: a verificar se alguém ganha…`
              : `${name(claim.from)} descartou. A ver se alguém reclama…`}
        </Message>
      </Bar>
    );
  }

  return <Bar><Message>Vez de {name(view.turn)}…</Message></Bar>;
}
