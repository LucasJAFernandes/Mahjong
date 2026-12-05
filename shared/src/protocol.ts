import type { Action, GameVariant } from './types';
import type { PlayerView } from './view';

export const BOT_NAMES = ['Bot Mei', 'Bot Lao', 'Bot Jun', 'Bot Wen'] as const;
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 4;
export const NICK_MAX = 14;

export const cleanNick = (v: unknown) =>
  String(v ?? '')
    .replace(/[^\p{L}\p{N} _.-]/gu, '')
    .trim()
    .slice(0, NICK_MAX);

export const cleanCode = (v: unknown) =>
  String(v ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, CODE_LENGTH);

export const cleanMinFan = (v: unknown) => (Number(v) === 3 ? 3 : 1);

export interface TableSeat {
  name: string;
  bot: boolean;
  host: boolean;
}

/** Estado de uma mesa online, tal como é enviado a cada pessoa. */
export interface TableState {
  code: string;
  variant: GameVariant;
  isHost: boolean;
  seats: TableSeat[];
  spectators: number;
  view: PlayerView;
}

export type Reply<T = object> = ({ ok: true } & T) | { ok: false; error: string };

export interface ClientToServerEvents {
  'table:create': (data: { name: string; minFan: number; variant: GameVariant }, reply: (r: Reply<{ code: string }>) => void) => void;
  'table:join': (data: { code: string; name: string }, reply: (r: Reply<{ code: string }>) => void) => void;
  'table:leave': () => void;
  'table:start': () => void;
  'table:next': () => void;
  'table:lobby': () => void;
  'table:minFan': (n: number) => void;
  'game:act': (action: Action) => void;
}

export interface ServerToClientEvents {
  'table:state': (state: TableState) => void;
  'table:closed': (reason: string) => void;
}
