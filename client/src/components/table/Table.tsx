import type { Action, PlayerView } from '@mahjong/shared';
import { Banner } from './Banner';
import { DiscardPool } from './DiscardPool';
import { MyArea } from './MyArea';
import { Opponent } from './Opponent';
import { InfoLine, ScoreBar } from './ScoreBar';
import { WallBar } from './WallBar';

interface Props {
  view: PlayerView;
  hints: boolean;
  resultHidden: boolean;
  onShowResult: () => void;
  send: (action: Action) => void;
}

/** A mesa: adversários nos três lados, descartes ao centro, a tua mão em baixo. */
export function Table({ view, ...rest }: Props) {
  // quem assiste vê a mesa a partir do lugar de Leste
  const bottom = view.me < 0 ? 0 : view.me;
  const right = (bottom + 1) % 4;
  const top = (bottom + 2) % 4;
  const left = (bottom + 3) % 4;

  return (
    <>
      <InfoLine view={view} />
      <ScoreBar view={view} />
      <div className="relative grid grid-cols-[minmax(46px,96px)_minmax(0,1fr)_minmax(46px,96px)] gap-2.5 rounded-[22px] border border-white/12 bg-[radial-gradient(900px_520px_at_50%_40%,var(--color-felt-light)_0,var(--color-felt)_45%,var(--color-felt-deep)_100%)] p-3 shadow-[inset_0_0_0_6px_rgb(0_0_0/.18),inset_0_0_60px_rgb(0_0_0/.35),0_18px_40px_rgb(0_0_0/.35)] [grid-template-areas:'top_top_top'_'left_mid_right'_'me_me_me'] max-[560px]:gap-2 max-[560px]:p-2">
        <Banner view={view} />
        <Opponent view={view} seat={top} position="top" />
        <Opponent view={view} seat={left} position="left" />
        <Opponent view={view} seat={right} position="right" />
        <div className="flex min-w-0 flex-col gap-2 [grid-area:mid]">
          <div className="grid grid-cols-2 gap-2">
            {[left, top, bottom, right].map((seat) => <DiscardPool key={seat} view={view} seat={seat} bottomSeat={bottom} />)}
          </div>
          <WallBar view={view} />
        </div>
        <MyArea view={view} seat={bottom} {...rest} />
      </div>
    </>
  );
}
