import { botClaimChoice, suggestDiscard } from './ai';
import { DEAD_WALL, scoreHand, type WinContext } from './scoring';
import { counts, isFlower, isValidTile, newWall, sortTiles, type Tile } from './tiles';
import type { Action, Claim, ClaimOption, ClaimResponse, GameState, GameVariant, Seat, TurnOption } from './types';

export const CLAIM_MS = 12_000;
export const START_SCORE = 1000;

export interface GameOptions {
  variant?: GameVariant;
  /** chamado sempre que o estado muda */
  onChange?: () => void;
  /** chamado antes de distribuir a mão seguinte (para sentar quem espera) */
  beforeHand?: () => void;
  /** multiplicador do tempo de "pensar" dos bots (0 nos testes) */
  speed?: number;
  claimMs?: number;
  random?: () => number;
}

export type Game = ReturnType<typeof createGame>;

const four = <T>(make: () => T): T[] => [make(), make(), make(), make()];

function removeTiles(tiles: Tile[], tile: Tile, n: number) {
  for (let i = tiles.length - 1; i >= 0 && n > 0; i--) {
    if (tiles[i] === tile) {
      tiles.splice(i, 1);
      n--;
    }
  }
}

/** Uma mesa de Mahjong: regras, turnos, reclamações e bots. */
export function createGame(options: GameOptions = {}) {
  const speed = options.speed ?? 1;
  const claimMs = options.claimMs ?? CLAIM_MS;
  const random = options.random ?? Math.random;

  const G: GameState = {
    variant: options.variant ?? 'hong-kong',
    matchOver: false,
    phase: 'lobby',
    seats: [],
    scores: four(() => START_SCORE),
    dealer: 0,
    rw: 0,
    handNo: 0,
    minFan: options.variant === 'chinese' ? 8 : 1,
    wall: [],
    hands: four<Tile[]>(() => []),
    melds: four(() => []),
    flowers: four<Tile[]>(() => []),
    discards: four<Tile[]>(() => []),
    turn: 0,
    drawn: null,
    drawSeq: 0,
    topts: [],
    last: null,
    claim: null,
    banner: null,
    result: null,
    kongDraw: false,
    v: 0,
    hid: 0,
    dice: [1, 1],
  };

  let bannerId = 0;
  let claimId = 0;
  let botTimer: ReturnType<typeof setTimeout> | undefined;
  let claimTimer: ReturnType<typeof setTimeout> | undefined;
  let destroyed = false;
  const queuedBotClaims = new Set<string>();

  const seatWind = (s: number) => (s - G.dealer + 4) % 4;
  const withDrawn = (s: number) => (G.drawn == null ? G.hands[s]!.slice() : [...G.hands[s]!, G.drawn]);

  function winContext(seat: number, selfDraw: boolean, robKong = false): WinContext {
    return {
      seatWind: seatWind(seat),
      rw: G.rw,
      selfDraw,
      flowers: G.flowers[seat]!,
      lastTile: G.wall.length === DEAD_WALL,
      kongDraw: selfDraw && G.kongDraw,
      robKong,
    };
  }

  function meetsMinimum(score: ReturnType<typeof scoreHand>) {
    if (!score) return false;
    const fan = G.variant === 'chinese' ? score.minimumFan ?? score.fan : score.fan;
    return fan >= G.minFan;
  }

  function push() {
    if (destroyed) return;
    G.v++;
    scheduleBots();
    options.onChange?.();
  }

  function showBanner(seat: number, text: string) {
    G.banner = { id: ++bannerId, seat, text };
  }

  function draw(seat: number, fromBack: boolean): Tile | null {
    for (; ;) {
      if (G.wall.length <= DEAD_WALL) return null;
      const t = (fromBack ? G.wall.pop() : G.wall.shift())!;
      if (isFlower(t)) {
        G.flowers[seat]!.push(t);
        showBanner(seat, 'Flor!');
        fromBack = true;
        continue;
      }
      return t;
    }
  }

  function turnOptions(seat: number): TurnOption[] {
    const all = withDrawn(seat);
    const out: TurnOption[] = [];
    const winningTile = G.drawn ?? all.at(-1)!;
    const r = scoreHand(all, G.melds[seat]!, { ...winContext(seat, true), winningTile }, G.variant);
    if (meetsMinimum(r)) out.push({ t: 'hu', fan: r!.fan });
    const c = counts(all);
    for (let t = 0; t < 34; t++) if (c[t] === 4) out.push({ t: 'ckong', tile: t });
    for (const m of G.melds[seat]!) {
      if (m.k === 'pung' && c[m.tiles[0]!]! >= 1) out.push({ t: 'akong', tile: m.tiles[0]! });
    }
    return out;
  }

  function startTurn(seat: number, afterKong: boolean) {
    const t = draw(seat, afterKong);
    if (t == null) return endDraw();
    G.turn = seat;
    G.drawn = t;
    G.drawSeq++;
    G.phase = 'turn';
    G.kongDraw = afterKong;
    G.claim = null;
    G.topts = turnOptions(seat);
    push();
  }

  function newHand() {
    G.hid++;
    G.handNo++;
    G.wall = newWall(random);
    G.hands = four<Tile[]>(() => []);
    G.melds = four(() => []);
    G.flowers = four<Tile[]>(() => []);
    G.discards = four<Tile[]>(() => []);
    G.result = null;
    G.claim = null;
    G.last = null;
    G.drawn = null;
    G.topts = [];
    G.banner = null;
    G.kongDraw = false;
    queuedBotClaims.clear();

    for (let i = 0; i < 4; i++) for (let k = 0; k < 13; k++) G.hands[i]!.push(G.wall.shift()!);
    for (let n = 0; n < 4; n++) {
      const s = (G.dealer + n) % 4;
      const hand = G.hands[s]!;
      let again = true;
      while (again) {
        again = false;
        for (let i = hand.length - 1; i >= 0; i--) {
          if (isFlower(hand[i]!)) {
            G.flowers[s]!.push(hand.splice(i, 1)[0]!);
            hand.push(G.wall.pop()!);
            again = true;
          }
        }
      }
    }
    G.hands.forEach(sortTiles);
    G.dice = [1 + Math.floor(random() * 6), 1 + Math.floor(random() * 6)];
    startTurn(G.dealer, false);
  }

  const nextAfterDiscard = () => startTurn((G.last!.seat + 1) % 4, false);

  function discard(seat: number, t: Tile) {
    const all = withDrawn(seat);
    const i = all.indexOf(t);
    if (i < 0) return;
    all.splice(i, 1);
    G.hands[seat] = sortTiles(all);
    G.drawn = null;
    G.topts = [];
    G.discards[seat]!.push(t);
    G.last = { seat, tile: t };
    G.kongDraw = false;
    G.banner = null;
    startClaim();
  }

  function startClaim() {
    const { tile: t, seat: from } = G.last!;
    const opts: Record<number, ClaimOption[]> = {};
    for (let n = 1; n < 4; n++) {
      const s = (from + n) % 4;
      const hand = G.hands[s]!;
      const c = counts(hand);
      const o: ClaimOption[] = [];
      const r = scoreHand([...hand, t], G.melds[s]!, { ...winContext(s, false), winningTile: t }, G.variant);
      if (meetsMinimum(r)) o.push({ t: 'hu', fan: r!.fan });
      if (c[t]! >= 3) o.push({ t: 'kong' });
      if (c[t]! >= 2) o.push({ t: 'pung' });
      // só o jogador seguinte pode fazer chow
      if (n === 1 && t < 27) {
        const rank = t % 9;
        if (rank >= 2 && c[t - 2] && c[t - 1]) o.push({ t: 'chow', seq: [t - 2, t - 1] });
        if (rank >= 1 && rank <= 7 && c[t - 1] && c[t + 1]) o.push({ t: 'chow', seq: [t - 1, t + 1] });
        if (rank <= 6 && c[t + 1] && c[t + 2]) o.push({ t: 'chow', seq: [t + 1, t + 2] });
      }
      if (o.length) opts[s] = o;
    }
    if (!Object.keys(opts).length) {
      G.claim = null;
      return nextAfterDiscard();
    }
    openClaim({ tile: t, from, opts, res: {}, rob: false });
  }

  function openClaim(base: Omit<Claim, 'id' | 'until'>) {
    const claim: Claim = { ...base, id: ++claimId, until: Date.now() + claimMs };
    G.phase = 'claim';
    G.claim = claim;
    const hid = G.hid;
    clearTimeout(claimTimer);
    claimTimer = setTimeout(() => {
      if (G.hid === hid && G.claim?.id === claim.id) resolveClaim();
    }, claimMs);
    push();
  }

  function respond(seat: number, choice: ClaimResponse) {
    const c = G.claim!;
    c.res[seat] = choice;
    if (Object.keys(c.opts).every((s) => c.res[Number(s)] !== undefined)) resolveClaim();
    else push();
  }

  /** Prioridade: Hu, depois Kong/Pung, depois Chow. */
  function resolveClaim() {
    clearTimeout(claimTimer);
    const c = G.claim;
    if (!c) return;
    const order = [1, 2, 3].map((n) => (c.from + n) % 4);
    const pick = (type: ClaimResponse['t']) => order.find((s) => c.res[s]?.t === type);

    let s = pick('hu');
    if (s !== undefined) return win(s, c.from, c.tile, c.rob);
    if (c.rob) {
      G.claim = null;
      return finishAddedKong(c.from, c.tile);
    }
    if ((s = pick('kong')) !== undefined) return claimMeld(s, 'kong');
    if ((s = pick('pung')) !== undefined) return claimMeld(s, 'pung');
    if ((s = pick('chow')) !== undefined) {
      const r = c.res[s]!;
      if (r.t === 'chow') return claimMeld(s, 'chow', r.seq);
    }
    G.claim = null;
    nextAfterDiscard();
  }

  function claimMeld(s: number, kind: 'pung' | 'kong' | 'chow', seq?: [Tile, Tile]) {
    const { tile: t, seat: from } = G.last!;
    G.discards[from]!.pop();
    const hand = G.hands[s]!;
    let tiles: Tile[];
    if (kind === 'pung') {
      removeTiles(hand, t, 2);
      tiles = [t, t, t];
    } else if (kind === 'kong') {
      removeTiles(hand, t, 3);
      tiles = [t, t, t, t];
    } else {
      removeTiles(hand, seq![0], 1);
      removeTiles(hand, seq![1], 1);
      tiles = sortTiles([...seq!, t]);
    }
    G.melds[s]!.push({ k: kind, tiles, open: true, from });
    showBanner(s, { pung: 'Pung!', kong: 'Kong!', chow: 'Chow!' }[kind]);
    G.claim = null;
    G.last = null;
    if (kind === 'kong') return startTurn(s, true);
    G.turn = s;
    G.drawn = null;
    G.phase = 'turn';
    G.topts = [];
    G.kongDraw = false;
    push();
  }

  function concealedKong(seat: number, t: Tile) {
    const all = withDrawn(seat);
    removeTiles(all, t, 4);
    G.hands[seat] = sortTiles(all);
    G.drawn = null;
    G.melds[seat]!.push({ k: 'ckong', tiles: [t, t, t, t], open: false });
    showBanner(seat, 'Kong!');
    startTurn(seat, true);
  }

  function addedKong(seat: number, t: Tile) {
    const opts: Record<number, ClaimOption[]> = {};
    for (let n = 1; n < 4; n++) {
      const s = (seat + n) % 4;
      const r = scoreHand([...G.hands[s]!, t], G.melds[s]!, { ...winContext(s, false, true), winningTile: t }, G.variant);
      if (meetsMinimum(r)) opts[s] = [{ t: 'hu', fan: r!.fan }];
    }
    if (!Object.keys(opts).length) return finishAddedKong(seat, t);
    G.topts = [];
    openClaim({ tile: t, from: seat, opts, res: {}, rob: true });
  }

  function finishAddedKong(seat: number, t: Tile) {
    const all = withDrawn(seat);
    removeTiles(all, t, 1);
    G.hands[seat] = sortTiles(all);
    G.drawn = null;
    for (const m of G.melds[seat]!) {
      if (m.k === 'pung' && m.tiles[0] === t) {
        m.k = 'kong';
        m.tiles = [t, t, t, t];
      }
    }
    showBanner(seat, 'Kong!');
    startTurn(seat, true);
  }

  function win(seat: number, from: number | null, claimed?: Tile, rob = false) {
    const selfDraw = from == null;
    const wt = selfDraw ? G.drawn! : claimed!;
    const r = scoreHand([...G.hands[seat]!, wt], G.melds[seat]!, { ...winContext(seat, selfDraw, rob), winningTile: wt }, G.variant);
    if (!r || !meetsMinimum(r)) return;

    if (rob) {
      // a peça roubada sai da mão de quem tentou o kong
      const all = withDrawn(from!);
      removeTiles(all, wt, 1);
      G.hands[from!] = sortTiles(all);
      G.drawn = null;
    }

    const pay = [0, 0, 0, 0];
    const dealer = G.dealer;
    if (G.variant === 'chinese') {
      for (let s = 0; s < 4; s++) {
        if (s === seat) continue;
        const amount = 8 + (selfDraw || s === from ? r.fan : 0);
        pay[s]! -= amount;
        pay[seat]! += amount;
      }
    } else if (selfDraw) {
      for (let s = 0; s < 4; s++) {
        if (s === seat) continue;
        let a = Math.max(1, Math.ceil(r.points / 2));
        if (s === dealer || seat === dealer) a *= 2;
        pay[s]! -= a;
        pay[seat]! += a;
      }
    } else {
      let a: number = r.points;
      if (from === dealer || seat === dealer) a *= 2;
      pay[from]! -= a;
      pay[seat]! += a;
    }
    for (let s = 0; s < 4; s++) G.scores[s]! += pay[s]!;

    G.result = { win: true, seat, from, wt, fan: r.fan, items: r.items, points: r.points, pay, rob };
    G.phase = 'end';
    G.matchOver = G.variant === 'chinese' && G.handNo >= 16;
    showBanner(seat, 'Hu!');
    G.claim = null;
    G.topts = [];
    push();
  }

  function endDraw() {
    G.result = { win: false, pay: [0, 0, 0, 0] };
    G.phase = 'end';
    G.matchOver = G.variant === 'chinese' && G.handNo >= 16;
    G.claim = null;
    G.topts = [];
    showBanner(G.turn, 'Empate');
    push();
  }

  /** Único ponto de entrada para as jogadas; ignora o que for inválido. */
  function act(seat: number, action: Action) {
    if (!action || typeof action !== 'object') return;

    if (G.phase === 'turn' && seat === G.turn) {
      if (action.k === 'disc' && isValidTile(action.t)) return discard(seat, action.t);
      if (action.k === 'hu' && G.topts.some((o) => o.t === 'hu')) return win(seat, null);
      if (action.k === 'ckong' && G.topts.some((o) => o.t === 'ckong' && o.tile === action.t))
        return concealedKong(seat, action.t);
      if (action.k === 'akong' && G.topts.some((o) => o.t === 'akong' && o.tile === action.t))
        return addedKong(seat, action.t);
      return;
    }

    const c = G.claim;
    if (G.phase !== 'claim' || !c || !c.opts[seat] || c.res[seat] !== undefined) return;
    if (action.k === 'pass') return respond(seat, { t: 'pass' });
    if (action.k === 'claim' && action.o) {
      const wanted = action.o;
      const match = c.opts[seat]!.find(
        (o) =>
          o.t === wanted.t &&
          (o.t !== 'chow' ||
            (wanted.t === 'chow' && wanted.seq?.[0] === o.seq[0] && wanted.seq?.[1] === o.seq[1])),
      );
      if (match) respond(seat, match);
    }
  }

  // ---------- bots ----------
  function scheduleBots() {
    clearTimeout(botTimer);
    const hid = G.hid;

    if (G.phase === 'turn' && G.seats[G.turn]?.bot) {
      const v = G.v;
      botTimer = setTimeout(
        () => {
          if (hid === G.hid && G.phase === 'turn' && G.v === v) botTurn();
        },
        (850 + random() * 750) * speed,
      );
    }

    const c = G.claim;
    if (G.phase !== 'claim' || !c) return;
    for (const key of Object.keys(c.opts)) {
      const s = Number(key);
      const id = `${c.id}:${s}`;
      if (!G.seats[s]?.bot || c.res[s] !== undefined || queuedBotClaims.has(id)) continue;
      queuedBotClaims.add(id);
      setTimeout(
        () => {
          queuedBotClaims.delete(id);
          if (destroyed || hid !== G.hid || G.claim?.id !== c.id || c.res[s] !== undefined) return;
          if (!G.seats[s]?.bot) return; // o jogador voltou entretanto
          const ctx = { seatWind: seatWind(s), rw: G.rw };
          respond(s, botClaimChoice(c.opts[s]!, c.tile, G.hands[s]!, ctx, random));
        },
        (500 + random() * 900) * speed,
      );
    }
  }

  function botTurn() {
    const s = G.turn;
    if (G.topts.some((o) => o.t === 'hu')) return win(s, null);
    const kong = G.topts.find((o) => o.t !== 'hu');
    if (kong && random() < 0.7) {
      return kong.t === 'ckong' ? concealedKong(s, kong.tile) : addedKong(s, kong.tile);
    }
    const ctx = { seatWind: seatWind(s), rw: G.rw };
    discard(s, suggestDiscard(withDrawn(s), G.melds[s]!, ctx, random));
  }

  function stopTimers() {
    clearTimeout(botTimer);
    clearTimeout(claimTimer);
    queuedBotClaims.clear();
  }

  return {
    state: G,
    claimMs,
    act,
    startMatch() {
      stopTimers();
      G.scores = four(() => START_SCORE);
      G.dealer = 0;
      G.rw = 0;
      G.handNo = 0;
      G.matchOver = false;
      newHand();
    },
    nextHand() {
      if (G.phase !== 'end' || G.matchOver) return;
      const r = G.result;
      const dealerStays = G.variant === 'chinese' ? false : r && (!r.win || r.seat === G.dealer);
      if (!dealerStays) {
        G.dealer = (G.dealer + 1) % 4;
        if (G.dealer === 0) G.rw = (G.rw + 1) % 4;
      }
      options.beforeHand?.();
      newHand();
    },
    toLobby() {
      stopTimers();
      G.phase = 'lobby';
      G.result = null;
      G.claim = null;
      G.hid++;
      push();
    },
    setSeats(seats: Seat[]) {
      G.seats = seats;
      push();
    },
    setMinFan(n: number) {
      G.minFan = G.variant === 'chinese' ? 8 : n;
      push();
    },
    destroy() {
      destroyed = true;
      G.hid++;
      stopTimers();
    },
  };
}
