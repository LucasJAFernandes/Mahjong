import {
    CompleteInfo,
    COMPLETE_TYPE,
    Hand,
    Janpai,
    JANPAI_ID,
    MCR_YAKU,
    McrUtil,
    Mentsu,
    WIND,
} from '@masaue/jan-js-lib';
import type { WinContext } from './scoring';
import type { Meld, Score } from './types';
import type { Tile } from './tiles';

const SUITS = [
    [JANPAI_ID.MAN_01, JANPAI_ID.MAN_02, JANPAI_ID.MAN_03, JANPAI_ID.MAN_04, JANPAI_ID.MAN_05, JANPAI_ID.MAN_06, JANPAI_ID.MAN_07, JANPAI_ID.MAN_08, JANPAI_ID.MAN_09],
    [JANPAI_ID.PIN_01, JANPAI_ID.PIN_02, JANPAI_ID.PIN_03, JANPAI_ID.PIN_04, JANPAI_ID.PIN_05, JANPAI_ID.PIN_06, JANPAI_ID.PIN_07, JANPAI_ID.PIN_08, JANPAI_ID.PIN_09],
    [JANPAI_ID.SOU_01, JANPAI_ID.SOU_02, JANPAI_ID.SOU_03, JANPAI_ID.SOU_04, JANPAI_ID.SOU_05, JANPAI_ID.SOU_06, JANPAI_ID.SOU_07, JANPAI_ID.SOU_08, JANPAI_ID.SOU_09],
] as const;

const HONORS = [JANPAI_ID.TON, JANPAI_ID.NAN, JANPAI_ID.SHA, JANPAI_ID.PEI, JANPAI_ID.CHUN, JANPAI_ID.FA, JANPAI_ID.BAI] as const;
const WINDS = [WIND.TON, WIND.NAN, WIND.SHA, WIND.PEI] as const;
type JanpaiID = (typeof SUITS)[number][number] | (typeof HONORS)[number];

export const MCR_FANS = Object.values(MCR_YAKU)
    .map(({ englishName, point }) => ({ name: englishName, fan: point }))
    .sort((a, b) => b.fan - a.fan || a.name.localeCompare(b.name));

function tileId(tile: Tile): JanpaiID {
    if (tile < 27) return SUITS[Math.floor(tile / 9)]![tile % 9]!;
    return HONORS[tile - 27]!;
}

function wind(seat: number) {
    return WINDS[seat % WINDS.length]!;
}

function completeType(ctx: WinContext) {
    if (ctx.robKong) return COMPLETE_TYPE.ROBBING_A_KONG;
    if (ctx.lastTile && ctx.kongDraw) return COMPLETE_TYPE.FINAL_DRAW_AND_WIN_ON_KONG;
    if (ctx.lastTile) return ctx.selfDraw ? COMPLETE_TYPE.FINAL_DRAW : COMPLETE_TYPE.FINAL_DISCARD;
    if (ctx.kongDraw) return COMPLETE_TYPE.WIN_ON_KONG;
    return ctx.selfDraw ? COMPLETE_TYPE.DRAW : COMPLETE_TYPE.DISCARD;
}

function fixMeld(hand: Hand, meld: Meld) {
    const firstTile = new Janpai(tileId(Math.min(...meld.tiles)));
    const fixed = meld.k === 'chow'
        ? Mentsu.createChowMentsu(firstTile, !meld.open)
        : meld.k === 'kong' || meld.k === 'ckong'
            ? Mentsu.createKongMentsu(firstTile, !meld.open)
            : Mentsu.createPungMentsu(firstTile, !meld.open);
    hand.fix(fixed);
}

export function scoreMcrHand(tiles: readonly Tile[], melds: readonly Meld[], ctx: WinContext): Score | null {
    const winningTile = ctx.winningTile ?? tiles.at(-1);
    if (winningTile === undefined || !tiles.includes(winningTile)) return null;

    const concealedTiles = [...tiles];
    concealedTiles.splice(concealedTiles.lastIndexOf(winningTile), 1);
    const hand = new Hand(concealedTiles.map((tile) => new Janpai(tileId(tile))));
    melds.forEach((meld) => fixMeld(hand, meld));

    const winningJanpai = new Janpai(tileId(winningTile));
    if (!hand.completableList.some((tile) => tile.equals(winningJanpai))) return null;

    const result = McrUtil.complete(
        hand,
        new CompleteInfo(winningJanpai, ctx.lastTile, wind(ctx.rw), wind(ctx.seatWind), completeType(ctx)),
    );
    const minimumFan = result.point;
    if (minimumFan === 0) return null;

    const items = result.yakuList.map((yaku) => ({ n: yaku.englishName, f: yaku.point }));
    for (let i = 0; i < ctx.flowers.length; i++) items.push({ n: 'Flower Tiles', f: 1 });
    const fan = minimumFan + ctx.flowers.length;
    return { fan, minimumFan, items, points: fan };
}