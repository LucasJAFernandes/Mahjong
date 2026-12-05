import { type Meld as MeldData, type Tile as TileId } from '@mahjong/shared';
import type { CSSProperties } from 'react';
import { cx } from '../lib/cx';

/** 'back' = peça virada para baixo */
export type Face = TileId | 'back';

export function TileArt({ face }: { face: Face }) {
  return (
    <svg viewBox="0 0 60 88" aria-hidden="true">
      {face === 'back' ? (
        <use href="#mj-back" />
      ) : (
        <>
          <use href="#mj-base" />
          <use href={`#mj-t${face}`} />
        </>
      )}
    </svg>
  );
}

export function Tile({ face, className, style }: { face: Face; className?: string; style?: CSSProperties }) {
  return (
    <div className={cx('tile', className)} style={style}>
      <TileArt face={face} />
    </div>
  );
}

export function Tiles({ faces, className }: { faces: readonly Face[]; className?: string }) {
  return faces.map((face, i) => <Tile key={i} face={face} className={className} />);
}

/** Grupo exposto. O kong fechado mostra só as duas peças do meio. */
export function Meld({ meld, className }: { meld: MeldData; className?: string }) {
  const faces: Face[] = meld.k === 'ckong' ? ['back', meld.tiles[0]!, meld.tiles[1]!, 'back'] : meld.tiles;
  return (
    <div className={cx('flex', className)}>
      <Tiles faces={faces} />
    </div>
  );
}
