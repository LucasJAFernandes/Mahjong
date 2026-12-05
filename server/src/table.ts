import { BOT_NAMES, createGame, viewFor, type Action, type Game, type GameVariant, type Seat, type TableState } from '@mahjong/shared';
import type { Config } from './config';

export interface Member {
  /** segredo do jogador; nunca é enviado a outras pessoas */
  token: string;
  name: string;
  seat: number | null;
  socketId: string | null;
  joinedAt: number;
  /** desligado há tempo suficiente para um bot jogar por ele */
  away: boolean;
  awayTimer?: NodeJS.Timeout;
  kickTimer?: NodeJS.Timeout;
}

export type SendState = (socketId: string, state: TableState) => void;

/**
 * Uma mesa online. O servidor é quem manda: corre o jogo e envia a cada
 * pessoa apenas aquilo que ela pode ver.
 */
export class Table {
  readonly members = new Map<string, Member>();
  private readonly game: Game;
  private hostToken = '';
  private emptyTimer?: NodeJS.Timeout;
  private closed = false;
  private joinCounter = 0;

  constructor(
    readonly code: string,
    minFan: number,
    readonly variant: GameVariant,
    private readonly config: Config,
    private readonly send: SendState,
    private readonly onEmpty: (table: Table) => void,
  ) {
    this.game = createGame({
      variant,
      onChange: () => this.broadcast(),
      speed: config.botSpeed,
      claimMs: config.claimMs,
    });
    this.game.state.minFan = variant === 'chinese' ? 8 : minFan;
  }

  get phase() {
    return this.game.state.phase;
  }

  private get list() {
    return [...this.members.values()].sort((a, b) => a.joinedAt - b.joinedAt);
  }

  /** Entrar pela primeira vez ou voltar a ligar-se. */
  connect(token: string, name: string, socketId: string): boolean {
    let m = this.members.get(token);
    if (!m) {
      if (this.members.size >= this.config.maxMembers) return false;
      m = { token, name, seat: null, socketId, joinedAt: ++this.joinCounter, away: false };
      this.members.set(token, m);
      if (!this.hostToken) this.hostToken = token;
      if (this.phase === 'lobby') this.assignSeats();
    } else {
      m.socketId = socketId;
      m.away = false;
      if (this.phase === 'lobby') {
        m.name = name;
        this.assignSeats();
      }
    }
    clearTimeout(m.awayTimer);
    clearTimeout(m.kickTimer);
    clearTimeout(this.emptyTimer);
    if (!this.members.get(this.hostToken)?.socketId) this.hostToken = token;
    return true;
  }

  disconnect(token: string) {
    const m = this.members.get(token);
    if (!m) return;
    m.socketId = null;
    clearTimeout(m.awayTimer);
    clearTimeout(m.kickTimer);
    m.awayTimer = setTimeout(() => {
      m.away = true;
      // quem só assistia não tem lugar a guardar
      if (m.seat === null) return this.remove(token);
      this.passHost();
      this.sync();
    }, this.config.awayMs);
    m.kickTimer = setTimeout(() => {
      if (this.phase === 'lobby') this.remove(token);
    }, this.config.lobbyKickMs);
    this.watchEmpty();
  }

  /** Saída definitiva. */
  remove(token: string) {
    const m = this.members.get(token);
    if (!m) return;
    clearTimeout(m.awayTimer);
    clearTimeout(m.kickTimer);
    this.members.delete(token);
    if (this.members.size === 0) return this.onEmpty(this);
    this.passHost();
    this.watchEmpty();
    this.sync();
  }

  private passHost() {
    if (this.members.get(this.hostToken)?.socketId) return;
    const next =
      this.list.find((m) => m.socketId && m.seat !== null) ?? this.list.find((m) => m.socketId);
    if (next) this.hostToken = next.token;
    else if (!this.members.has(this.hostToken)) this.hostToken = this.list[0]?.token ?? '';
  }

  private watchEmpty() {
    clearTimeout(this.emptyTimer);
    if (this.list.some((m) => m.socketId)) return;
    this.emptyTimer = setTimeout(() => this.onEmpty(this), this.config.emptyTableMs);
  }

  /** Senta quem está à espera: primeiro em lugares livres, depois nos de ausentes. */
  private assignSeats() {
    for (const m of this.list) {
      if (m.seat !== null || !m.socketId) continue;
      const taken = new Map(this.list.filter((x) => x.seat !== null).map((x) => [x.seat!, x]));
      let seat = [0, 1, 2, 3].find((i) => !taken.has(i));
      if (seat === undefined) {
        seat = [0, 1, 2, 3].find((i) => taken.get(i)!.away);
        if (seat === undefined) return;
        taken.get(seat)!.seat = null;
      }
      m.seat = seat;
    }
  }

  private engineSeats(): Seat[] {
    const current = this.game.state.seats;
    const used = new Set<string>();
    return [0, 1, 2, 3].map((i) => {
      const m = this.list.find((x) => x.seat === i);
      if (m) return { name: m.name, bot: m.away };
      const old = current[i];
      const keep = old?.bot && (BOT_NAMES as readonly string[]).includes(old.name) && !used.has(old.name);
      const name = keep ? old.name : BOT_NAMES.find((n) => !used.has(n) && !current.some((s) => s.name === n))
        ?? BOT_NAMES.find((n) => !used.has(n))!;
      used.add(name);
      return { name, bot: true };
    });
  }

  /** Atualiza os lugares no motor e envia o estado a todos. */
  sync() {
    if (this.closed) return;
    const seats = this.engineSeats();
    if (JSON.stringify(seats) !== JSON.stringify(this.game.state.seats)) this.game.setSeats(seats);
    else this.broadcast();
  }

  private broadcast() {
    if (this.closed || this.game.state.seats.length === 0) return;
    const G = this.game.state;
    const members = this.list;
    const seats = G.seats.map((s, i) => {
      const m = members.find((x) => x.seat === i);
      return { name: s.name, bot: s.bot, host: !!m && m.token === this.hostToken };
    });
    const spectators = members.filter((m) => m.seat === null).length;
    for (const m of members) {
      if (!m.socketId) continue;
      this.send(m.socketId, {
        code: this.code,
        variant: this.variant,
        isHost: m.token === this.hostToken,
        seats,
        spectators,
        view: viewFor(G, m.seat ?? -1, this.game.claimMs),
      });
    }
  }

  start(token: string) {
    if (token !== this.hostToken || this.phase !== 'lobby') return;
    this.assignSeats();
    this.game.state.seats = this.engineSeats();
    this.game.startMatch();
  }

  next(token: string) {
    if (token !== this.hostToken || this.phase !== 'end') return;
    this.assignSeats();
    this.game.state.seats = this.engineSeats();
    this.game.nextHand();
  }

  toLobby(token: string) {
    if (token !== this.hostToken || this.phase === 'lobby') return;
    for (const m of this.list) {
      if (!m.away) continue;
      clearTimeout(m.awayTimer);
      clearTimeout(m.kickTimer);
      this.members.delete(m.token);
    }
    this.game.toLobby();
    this.assignSeats();
    this.sync();
  }

  setMinFan(token: string, minFan: number) {
    if (this.variant === 'chinese' || token !== this.hostToken || this.phase !== 'lobby') return;
    this.game.setMinFan(minFan);
  }

  act(token: string, action: Action) {
    const seat = this.members.get(token)?.seat;
    if (seat === null || seat === undefined) return;
    this.game.act(seat, action);
  }

  destroy() {
    this.closed = true;
    clearTimeout(this.emptyTimer);
    for (const m of this.members.values()) {
      clearTimeout(m.awayTimer);
      clearTimeout(m.kickTimer);
    }
    this.members.clear();
    this.game.destroy();
  }
}
