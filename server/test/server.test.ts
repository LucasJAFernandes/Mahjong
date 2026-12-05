import type { AddressInfo } from 'node:net';
import { randomUUID } from 'node:crypto';
import type { ClientToServerEvents, GameVariant, Reply, ServerToClientEvents, TableState } from '@mahjong/shared';
import { io, type Socket } from 'socket.io-client';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { createApp } from '../src/app';

type Client = Socket<ServerToClientEvents, ClientToServerEvents> & { state?: TableState; token: string };

let server: ReturnType<typeof createApp>;
let url: string;
const clients: Client[] = [];

beforeEach(async () => {
  server = createApp({ awayMs: 60, lobbyKickMs: 250, emptyTableMs: 500, botSpeed: 0.01, claimMs: 150 });
  await new Promise<void>((done) => server.httpServer.listen(0, done));
  url = `http://localhost:${(server.httpServer.address() as AddressInfo).port}`;
});

afterEach(async () => {
  clients.splice(0).forEach((c) => c.disconnect());
  await server.close();
});

async function client(token: string = randomUUID(), extra: object = {}): Promise<Client> {
  const c = io(url, { auth: { token }, transports: ['websocket'], forceNew: true, reconnection: false, ...extra }) as Client;
  c.token = token;
  c.on('table:state', (s) => (c.state = s));
  clients.push(c);
  await new Promise<void>((done, fail) => {
    c.on('connect', () => done());
    c.on('connect_error', fail);
  });
  return c;
}

const create = (c: Client, name: string, variant: GameVariant = 'hong-kong') =>
  new Promise<Reply<{ code: string }>>((r) => c.emit('table:create', { name, minFan: 1, variant }, r));
const join = (c: Client, code: string, name: string) =>
  new Promise<Reply<{ code: string }>>((r) => c.emit('table:join', { code, name }, r));

async function until(check: () => unknown, ms = 4000) {
  const end = Date.now() + ms;
  while (!check()) {
    if (Date.now() > end) throw new Error('tempo esgotado: ' + check);
    await new Promise((r) => setTimeout(r, 10));
  }
}

async function twoPlayers() {
  const a = await client();
  const b = await client();
  const made = await create(a, 'Ana');
  if (!made.ok) throw new Error(made.error);
  await join(b, made.code.toLowerCase(), 'Rui');
  await until(() => a.state?.seats[1]?.name === 'Rui' && b.state);
  return { a, b, code: made.code };
}

describe('mesas online', () => {
  test('a variante escolhida pelo anfitrião é enviada a todos os jogadores', async () => {
    const a = await client();
    const b = await client();
    const made = await create(a, 'Ana', 'chinese');
    if (!made.ok) throw new Error(made.error);
    await join(b, made.code, 'Rui');
    await until(() => a.state?.variant === 'chinese' && b.state?.variant === 'chinese');
    expect(a.state!.variant).toBe('chinese');
    expect(b.state!.variant).toBe('chinese');
    expect(a.state!.view.minFan).toBe(8);
    expect(b.state!.view.minFan).toBe(8);
  });

  test('criar, entrar e preencher com bots', async () => {
    const { a, b } = await twoPlayers();
    expect(a.state!.isHost).toBe(true);
    expect(b.state!.isHost).toBe(false);
    expect(b.state!.view.me).toBe(1);
    expect(a.state!.seats.map((s) => s.bot)).toEqual([false, false, true, true]);
    expect(new Set(a.state!.seats.map((s) => s.name)).size).toBe(4);
  });

  test('só o anfitrião começa e ninguém recebe mãos ou segredos alheios', async () => {
    const { a, b } = await twoPlayers();
    b.emit('table:start');
    await new Promise((r) => setTimeout(r, 60));
    expect(b.state!.view.phase).toBe('lobby');
    a.emit('table:start');
    await until(() => b.state!.view.phase !== 'lobby');
    const view = b.state!.view;
    expect(view.hands[1]!.length).toBeGreaterThan(0);
    expect([view.hands[0], view.hands[2], view.hands[3]]).toEqual([null, null, null]);
    const wire = JSON.stringify(b.state);
    expect(wire).not.toContain(a.token);
    expect(wire).not.toContain('"wall"');
  });

  test('uma mão joga-se até ao fim e o anfitrião avança', async () => {
    const { a, b } = await twoPlayers();
    const autoplay = (c: Client) =>
      c.on('table:state', ({ view }) => {
        if (view.phase === 'turn' && view.turn === view.me) {
          c.emit('game:act', { k: 'disc', t: view.drawn ?? view.hands[view.me]![0]! });
        } else if (view.phase === 'claim' && view.claim?.options && !view.claim.answered) {
          c.emit('game:act', { k: 'pass' });
        }
      });
    // limite de pedidos folgado para este ritmo acelerado
    autoplay(a);
    autoplay(b);
    a.emit('table:start');
    await until(() => a.state?.view.phase === 'end', 20_000);
    expect(a.state!.view.hands.every(Array.isArray)).toBe(true);
    a.removeAllListeners('table:state');
    b.removeAllListeners('table:state');
    a.on('table:state', (s) => (a.state = s));
    a.emit('table:next');
    await until(() => a.state!.view.handNo === 2);
  }, 30_000);

  test('quem cai é substituído por um bot e recupera o lugar ao voltar', async () => {
    const { a, b, code } = await twoPlayers();
    a.emit('table:start');
    await until(() => a.state!.view.phase !== 'lobby');
    b.disconnect();
    await until(() => a.state!.seats[1]!.bot);
    expect(a.state!.seats[1]!.name).toBe('Rui');
    const again = await client(b.token);
    expect((await join(again, code, 'Rui')).ok).toBe(true);
    await until(() => again.state?.view.me === 1 && !a.state!.seats[1]!.bot);
  });

  test('se o anfitrião sair, outra pessoa passa a anfitrião', async () => {
    const { a, b } = await twoPlayers();
    a.emit('table:leave');
    await until(() => b.state!.isHost);
    expect(b.state!.seats[0]!.bot).toBe(true);
  });

  test('quem entra a meio assiste sem ver mãos', async () => {
    const { a, code } = await twoPlayers();
    a.emit('table:start');
    await until(() => a.state!.view.phase !== 'lobby');
    const c = await client();
    await join(c, code, 'Eva');
    await until(() => c.state);
    expect(c.state!.view.me).toBe(-1);
    if (c.state!.view.phase !== 'end') expect(c.state!.view.hands).toEqual([null, null, null, null]);
  });

  test('a mesa vazia é apagada', async () => {
    const { a, b, code } = await twoPlayers();
    a.disconnect();
    b.disconnect();
    await new Promise((r) => setTimeout(r, 900));
    const c = await client();
    expect(await join(c, code, 'Eva')).toEqual({ ok: false, error: `Mesa ${code} não encontrada.` });
  });

  test('recusa origens estranhas, identificação inválida e dados lixo', async () => {
    await expect(client(randomUUID(), { extraHeaders: { origin: 'https://outro-site.example' } })).rejects.toBeTruthy();
    await expect(client('curto')).rejects.toBeTruthy();
    const c = await client(randomUUID(), { extraHeaders: { origin: 'http://tauri.localhost' } });
    c.emit('table:create', null as never, null as never);
    c.emit('game:act', 'x' as never);
    c.emit('table:join', undefined as never, undefined as never);
    const health = (await (await fetch(`${url}/api/health`)).json()) as { ok: boolean };
    expect(health.ok).toBe(true);
  });
});
