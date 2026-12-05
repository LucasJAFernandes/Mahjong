import { randomInt } from 'node:crypto';
import {
  CODE_ALPHABET,
  CODE_LENGTH,
  cleanCode,
  cleanMinFan,
  cleanNick,
  type ClientToServerEvents,
  type Reply,
  type ServerToClientEvents,
} from '@mahjong/shared';
import type { Server, Socket } from 'socket.io';
import type { Config } from './config';
import { Table } from './table';

interface SocketData {
  token: string;
  code?: string;
}

export type GameServer = Server<ClientToServerEvents, ServerToClientEvents, object, SocketData>;
type GameSocket = Socket<ClientToServerEvents, ServerToClientEvents, object, SocketData>;

const TOKEN = /^[A-Za-z0-9-]{16,64}$/;

/** Limite simples de pedidos: `capacity` de rajada, `perSecond` de recarga. */
function bucket(capacity: number, perSecond: number) {
  let tokens = capacity;
  let last = Date.now();
  return () => {
    const now = Date.now();
    tokens = Math.min(capacity, tokens + ((now - last) / 1000) * perSecond);
    last = now;
    if (tokens < 1) return false;
    tokens -= 1;
    return true;
  };
}

export function registerSockets(io: GameServer, config: Config) {
  const tables = new Map<string, Table>();

  const closeTable = (table: Table) => {
    tables.delete(table.code);
    table.destroy();
  };

  function newCode(): string {
    let code: string;
    do {
      code = Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
    } while (tables.has(code));
    return code;
  }

  function leaveCurrent(socket: GameSocket) {
    const { code, token } = socket.data;
    socket.data.code = undefined;
    if (code) tables.get(code)?.remove(token);
  }

  /** Liga este socket à mesa, expulsando outro separador com o mesmo jogador. */
  function attach(socket: GameSocket, table: Table, name: string): boolean {
    const previous = table.members.get(socket.data.token)?.socketId;
    if (!table.connect(socket.data.token, name, socket.id)) return false;
    socket.data.code = table.code;
    if (previous && previous !== socket.id) {
      const other = io.sockets.sockets.get(previous);
      if (other) {
        other.data.code = undefined;
        other.emit('table:closed', 'Abriste esta mesa noutro separador.');
      }
    }
    return true;
  }

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (typeof token !== 'string' || !TOKEN.test(token)) return next(new Error('identificação inválida'));
    socket.data.token = token;
    next();
  });

  io.on('connection', (socket) => {
    const allow = bucket(30, 10);
    const allowEntry = bucket(8, 0.2); // criar/entrar: evita adivinhar códigos

    const current = () => (socket.data.code ? tables.get(socket.data.code) : undefined);
    const answer = <T>(reply: unknown, value: Reply<T>) => {
      if (typeof reply === 'function') reply(value);
    };

    socket.on('table:create', (data, reply) => {
      if (!allow() || !allowEntry()) return answer(reply, { ok: false, error: 'Demasiados pedidos. Espera um pouco.' });
      leaveCurrent(socket);
      if (tables.size >= config.maxTables) {
        return answer(reply, { ok: false, error: 'O servidor está cheio. Tenta mais tarde.' });
      }
      const table = new Table(
        newCode(),
        cleanMinFan(data?.minFan),
        data?.variant === 'chinese' ? 'chinese' : 'hong-kong',
        config,
        (id, state) => io.to(id).emit('table:state', state),
        closeTable,
      );
      tables.set(table.code, table);
      attach(socket, table, cleanNick(data?.name) || 'Jogador');
      answer(reply, { ok: true, code: table.code });
      table.sync();
    });

    socket.on('table:join', (data, reply) => {
      const code = cleanCode(data?.code);
      const rejoin = tables.get(code)?.members.has(socket.data.token);
      if (!allow() || (!rejoin && !allowEntry())) {
        return answer(reply, { ok: false, error: 'Demasiados pedidos. Espera um pouco.' });
      }
      const table = tables.get(code);
      if (!table) return answer(reply, { ok: false, error: `Mesa ${code} não encontrada.` });
      if (socket.data.code !== code) leaveCurrent(socket);
      if (!attach(socket, table, cleanNick(data?.name) || 'Jogador')) {
        return answer(reply, { ok: false, error: 'Esta mesa está cheia.' });
      }
      answer(reply, { ok: true, code });
      table.sync();
    });

    socket.on('table:leave', () => leaveCurrent(socket));
    socket.on('table:start', () => allow() && current()?.start(socket.data.token));
    socket.on('table:next', () => allow() && current()?.next(socket.data.token));
    socket.on('table:lobby', () => allow() && current()?.toLobby(socket.data.token));
    socket.on('table:minFan', (n) => allow() && current()?.setMinFan(socket.data.token, cleanMinFan(n)));
    socket.on('game:act', (action) => {
      if (!allow() || !action || typeof action !== 'object') return;
      try {
        current()?.act(socket.data.token, action);
      } catch (err) {
        console.error('jogada inválida', err);
      }
    });

    socket.on('disconnect', () => {
      const table = current();
      // só conta se este ainda for o socket ativo do jogador
      if (table?.members.get(socket.data.token)?.socketId === socket.id) table.disconnect(socket.data.token);
    });
  });

  return {
    tables,
    closeAll() {
      for (const table of [...tables.values()]) closeTable(table);
    },
  };
}
