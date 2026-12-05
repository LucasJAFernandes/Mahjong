import { fileURLToPath } from 'node:url';

/** Origens usadas pela app de desktop/telemóvel feita com Tauri. */
const TAURI_ORIGINS = ['tauri://localhost', 'http://tauri.localhost', 'https://tauri.localhost'];

export interface Config {
  port: number;
  /** pasta com o site já compilado */
  clientDist: string;
  /** origens extra autorizadas a ligar (além do próprio domínio e do Tauri) */
  allowedOrigins: Set<string>;
  /** tempo sem ligação até um bot assumir o lugar */
  awayMs: number;
  /** tempo sem ligação até sair da sala de espera */
  lobbyKickMs: number;
  /** tempo sem ninguém ligado até a mesa ser apagada */
  emptyTableMs: number;
  maxTables: number;
  maxMembers: number;
  botSpeed: number;
  claimMs: number;
}

export function loadConfig(overrides: Partial<Config> = {}): Config {
  const extra = (process.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);
  return {
    port: Number(process.env.PORT) || 3001,
    clientDist: process.env.CLIENT_DIST || fileURLToPath(new URL('../../client/dist', import.meta.url)),
    allowedOrigins: new Set([...TAURI_ORIGINS, ...extra]),
    awayMs: 8_000,
    lobbyKickMs: 120_000,
    emptyTableMs: 5 * 60_000,
    maxTables: 500,
    maxMembers: 8,
    botSpeed: 1,
    claimMs: 12_000,
    ...overrides,
  };
}
