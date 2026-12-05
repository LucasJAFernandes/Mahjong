import { WIND_CH } from '@mahjong/shared';
import { memo, type ReactNode } from 'react';

const IVORY = '#f6efdb';
const RED = '#c0392b';
const GREEN = '#1f7a45';
const CJK = "'Mahjong CJK', 'Noto Serif SC', 'Songti SC', SimSun, serif";

type Point = [number, number];

const DOTS: Record<number, Point[]> = {
  1: [[30, 40]],
  2: [[30, 22], [30, 58]],
  3: [[16, 18], [30, 40], [44, 62]],
  4: [[19, 24], [41, 24], [19, 56], [41, 56]],
  5: [[19, 22], [41, 22], [30, 40], [19, 58], [41, 58]],
  6: [[19, 16], [41, 16], [19, 40], [41, 40], [19, 64], [41, 64]],
  7: [[14, 12], [28, 21], [42, 30], [19, 52], [41, 52], [19, 68], [41, 68]],
  8: [[19, 13], [41, 13], [19, 31], [41, 31], [19, 49], [41, 49], [19, 67], [41, 67]],
  9: [[16, 16], [30, 16], [44, 16], [16, 40], [30, 40], [44, 40], [16, 64], [30, 64], [44, 64]],
};

function Dots({ n }: { n: number }) {
  const r = n === 1 ? 15 : n <= 3 ? 10 : n <= 6 ? 8.5 : 7;
  const colors = ['#1c4f9c', GREEN, RED];
  return DOTS[n]!.map(([x, y], i) => {
    let color = n === 1 || ((n === 5 || n === 9) && i === (n === 5 ? 2 : 4)) ? RED : colors[i % 2]!;
    if (n === 7 && i < 3) color = GREEN;
    return (
      <g key={i}>
        <circle cx={x} cy={y} r={r} fill={color} />
        <circle cx={x} cy={y} r={r * 0.62} fill="none" stroke={IVORY} strokeWidth="1.6" />
        <circle cx={x} cy={y} r={r * 0.24} fill={IVORY} />
      </g>
    );
  });
}

const BAMBOO: Record<number, Point[]> = {
  2: [[30, 22], [30, 60]],
  3: [[30, 20], [18, 58], [42, 58]],
  4: [[18, 22], [42, 22], [18, 58], [42, 58]],
  5: [[18, 22], [42, 22], [30, 40], [18, 58], [42, 58]],
  6: [[16, 22], [30, 22], [44, 22], [16, 58], [30, 58], [44, 58]],
  7: [[30, 14], [16, 44], [30, 44], [44, 44], [16, 66], [30, 66], [44, 66]],
  8: [[12, 24], [24, 24], [36, 24], [48, 24], [12, 58], [24, 58], [36, 58], [48, 58]],
  9: [[16, 16], [30, 16], [44, 16], [16, 40], [30, 40], [44, 40], [16, 64], [30, 64], [44, 64]],
};

function Bamboo({ n }: { n: number }) {
  if (n === 1) {
    // o 1 de bambu é um pássaro
    return (
      <>
        <ellipse cx="30" cy="48" rx="15" ry="12" fill={GREEN} />
        <circle cx="40" cy="33" r="8.5" fill={GREEN} />
        <path d="M47 32l9 3-9 4z" fill={RED} />
        <path d="M17 52L4 68l17-7z" fill={RED} />
        <circle cx="42" cy="31" r="1.7" fill={IVORY} />
        <path d="M24 44q6 6 14 0" stroke={IVORY} strokeWidth="1.6" fill="none" />
      </>
    );
  }
  const height = n <= 6 ? 28 : n === 8 ? 26 : 20;
  return BAMBOO[n]!.map(([x, y], i) => {
    const red = (n === 5 && i === 2) || (n === 7 && i === 0) || (n === 9 && x === 30);
    return (
      <g key={i}>
        <rect x={x - 3.6} y={y - height / 2} width="7.2" height={height} rx="3" fill={red ? RED : GREEN} />
        <rect x={x - 3.6} y={y - 0.7} width="7.2" height="1.4" fill={IVORY} />
      </g>
    );
  });
}

function Glyph({ x = 30, y, size, color, children }: { x?: number; y: number; size: number; color: string; children: ReactNode }) {
  return (
    <text x={x} y={y} fontSize={size} fill={color} fontFamily={CJK} fontWeight="900" textAnchor="middle">
      {children}
    </text>
  );
}

function face(t: number): ReactNode {
  if (t < 9) {
    return (
      <>
        <Glyph y={40} size={31} color="#1b1b1b">{'一二三四五六七八九'[t]}</Glyph>
        <Glyph y={72} size={27} color={RED}>萬</Glyph>
      </>
    );
  }
  if (t < 18) return <Dots n={t - 8} />;
  if (t < 27) return <Bamboo n={t - 17} />;
  if (t < 31) return <Glyph y={58} size={46} color="#1b1b1b">{WIND_CH[t - 27]}</Glyph>;
  if (t === 31) return <Glyph y={58} size={48} color={RED}>中</Glyph>;
  if (t === 32) return <Glyph y={58} size={46} color={GREEN}>發</Glyph>;
  if (t === 33) {
    return (
      <>
        <rect x="13" y="12" width="34" height="56" rx="4" fill="none" stroke="#2a5cab" strokeWidth="3.4" />
        <rect x="19" y="18" width="22" height="44" rx="2" fill="none" stroke="#2a5cab" strokeWidth="1.4" />
      </>
    );
  }
  const k = (t - 34) % 4;
  const flower = t < 38;
  const char = flower ? '梅蘭菊竹'[k] : '春夏秋冬'[k];
  const color = (flower ? ['#c2185b', '#7b3fa0', '#c77d00', GREEN] : ['#2e7d32', '#d84315', '#8d5a00', '#1c4f9c'])[k]!;
  return (
    <>
      <circle cx="30" cy="42" r="23" fill={color} opacity=".12" />
      <Glyph y={54} size={36} color={color}>{char}</Glyph>
      <text x="9" y="17" fontSize="13" fill={color} fontFamily="Inter, sans-serif" fontWeight="700">{k + 1}</text>
    </>
  );
}

/** Desenhos de todas as peças, definidos uma vez e reutilizados com <use>. */
export const TileSprite = memo(function TileSprite() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
        <symbol id="mj-base" viewBox="0 0 60 88">
          <rect x="0" y="6" width="60" height="82" rx="8" fill="var(--color-tile-side)" />
          <rect x="0" y="0" width="60" height="82" rx="8" fill={IVORY} />
          <rect x=".75" y=".75" width="58.5" height="80.5" rx="7.5" fill="none" stroke="#cfc3a0" strokeWidth="1.5" />
        </symbol>
        <symbol id="mj-back" viewBox="0 0 60 88">
          <rect x="0" y="6" width="60" height="82" rx="8" fill="var(--color-tile-side)" />
          <rect x="0" y="0" width="60" height="82" rx="8" fill="var(--color-tile-back)" />
          <rect x="6" y="6" width="48" height="70" rx="4" fill="none" stroke="#e3bb55" strokeOpacity=".75" strokeWidth="1.6" />
          <path d="M30 18l12 23-12 23-12-23z" fill="none" stroke="#e3bb55" strokeOpacity=".6" strokeWidth="1.4" />
        </symbol>
        {Array.from({ length: 42 }, (_, t) => (
          <symbol key={t} id={`mj-t${t}`} viewBox="0 0 60 88">
            {face(t)}
          </symbol>
        ))}
      </defs>
    </svg>
  );
});
