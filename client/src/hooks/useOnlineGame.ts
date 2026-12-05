import type { Action, ClientToServerEvents, GameVariant, Reply, ServerToClientEvents, TableState } from '@mahjong/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { SERVER_URL } from '../lib/env';
import { playerToken, session } from '../lib/storage';
import { toast } from '../lib/toast';
import { useI18n } from '../lib/i18n';

type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;
type Entry = { name: string } & ({ create: true; minFan: number; variant: GameVariant } | { create: false; code: string });

export const SAVED_TABLE = 'mj_table';
const SLOW_MS = 4_000;
const GIVE_UP_MS = 90_000;

/** Mesa online: o servidor manda no jogo, aqui só se mostra e se enviam jogadas. */
export function useOnlineGame() {
  const { t, serverMessage } = useI18n();
  const messages = useRef({ t, serverMessage });
  messages.current = { t, serverMessage };
  const socket = useRef<GameSocket | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [table, setTable] = useState<TableState | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [reconnecting, setReconnecting] = useState(false);

  const close = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    socket.current?.removeAllListeners();
    socket.current?.disconnect();
    socket.current = null;
  }, []);

  /** Esquece a mesa e volta ao ecrã inicial. */
  const forget = useCallback(() => {
    close();
    session.write(SAVED_TABLE, null);
    setTable(null);
    setBusy(null);
    setReconnecting(false);
  }, [close]);

  const enter = useCallback(
    (entry: Entry) => {
      close();
      const options = { auth: { token: playerToken() }, reconnectionDelayMax: 5000 };
      const s: GameSocket = SERVER_URL ? io(SERVER_URL, options) : io(options);
      socket.current = s;
      let code = entry.create ? null : entry.code;
      let joined = false;

      setBusy('online.connecting');
      timers.current = [
        // os alojamentos gratuitos adormecem quando ninguém joga
        setTimeout(() => setBusy('online.waking'), SLOW_MS),
        setTimeout(() => {
          toast(messages.current.t('online.failed'));
          forget();
        }, GIVE_UP_MS),
      ];

      const onReply = (reply: Reply<{ code: string }>) => {
        if (!reply.ok) {
          toast(messages.current.serverMessage(reply.error));
          return forget();
        }
        joined = true;
        code = reply.code;
        timers.current.forEach(clearTimeout);
        session.write(SAVED_TABLE, code);
        setBusy(null);
        setReconnecting(false);
      };

      s.on('connect', () => {
        if (!joined && entry.create) s.emit('table:create', { name: entry.name, minFan: entry.minFan, variant: entry.variant }, onReply);
        else s.emit('table:join', { code: code!, name: entry.name }, onReply);
      });
      s.on('connect_error', (error) => {
        // o servidor recusou: não vale a pena insistir
        if (!s.active) {
          toast(messages.current.t('online.connectError', { error: messages.current.serverMessage(error.message) }));
          forget();
        }
      });
      s.on('disconnect', () => joined && setReconnecting(true));
      s.on('table:state', setTable);
      s.on('table:closed', (reason) => {
        toast(messages.current.serverMessage(reason));
        forget();
      });
    },
    [close, forget],
  );

  useEffect(() => close, [close]);

  return {
    table,
    busy,
    reconnecting,
    create: useCallback((name: string, minFan: number, variant: GameVariant) => enter({ create: true, name, minFan, variant }), [enter]),
    join: useCallback((code: string, name: string) => enter({ create: false, code, name }), [enter]),
    leave: useCallback(() => {
      socket.current?.emit('table:leave');
      forget();
    }, [forget]),
    start: useCallback(() => socket.current?.emit('table:start'), []),
    nextHand: useCallback(() => socket.current?.emit('table:next'), []),
    toLobby: useCallback(() => socket.current?.emit('table:lobby'), []),
    setMinFan: useCallback((n: number) => socket.current?.emit('table:minFan', n), []),
    send: useCallback((action: Action) => {
      // sem ligação, não acumular jogadas antigas para enviar depois
      if (socket.current?.connected) socket.current.emit('game:act', action);
    }, []),
  };
}
