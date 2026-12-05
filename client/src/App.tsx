import { cleanCode, cleanMinFan, cleanNick, NICK_MAX } from '@mahjong/shared';
import { useCallback, useEffect, useState } from 'react';
import { Home } from './components/Home';
import { Lobby } from './components/Lobby';
import { ResultModal } from './components/ResultModal';
import { RulesModal } from './components/RulesModal';
import { Table } from './components/table/Table';
import { TileSprite } from './components/TileSprite';
import { Toaster } from './components/Toaster';
import { TopBar } from './components/TopBar';
import { useGameEffects } from './hooks/useGameEffects';
import { SAVED_TABLE, useOnlineGame } from './hooks/useOnlineGame';
import { usePreference } from './hooks/usePreference';
import { useSoloGame } from './hooks/useSoloGame';
import { ONLINE_AVAILABLE } from './lib/env';
import { setSoundEnabled } from './lib/sound';
import { session } from './lib/storage';

const invitedTo = () => cleanCode(new URLSearchParams(location.search).get('mesa'));

export function App() {
  const [nick, setNick] = usePreference('mj_nick', '');
  const [minFan, setMinFan] = usePreference('mj_minfan', '1');
  const [hintsPref, setHints] = usePreference('mj_hints', 'on');
  const [soundPref, setSound] = usePreference('mj_sound', 'on');
  const [showRules, setShowRules] = useState(false);
  const [hiddenResult, setHiddenResult] = useState<number | null>(null);
  const [invite] = useState(invitedTo);

  const solo = useSoloGame();
  const online = useOnlineGame();
  const { join } = online;

  const hints = hintsPref === 'on';
  const sound = soundPref === 'on';
  setSoundEnabled(sound);

  const view = solo.view ?? online.table?.view ?? null;
  const table = solo.view ? null : online.table;
  const playing = !!view && view.phase !== 'lobby';
  const resultHidden = !!view && hiddenResult === view.hid;
  useGameEffects(view);

  // depois de recarregar a página, voltar à mesa onde estava
  useEffect(() => {
    const saved = session.read(SAVED_TABLE);
    if (saved && ONLINE_AVAILABLE) join(saved, cleanNick(nick) || 'Jogador');
    // só ao abrir a aplicação
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [join]);

  // o convite (?mesa=ABCD) já foi usado: limpar o endereço
  useEffect(() => {
    if (online.table && location.search) history.replaceState(null, '', location.pathname);
  }, [online.table]);

  function leave() {
    if (solo.view) solo.stop();
    else online.leave();
    setHiddenResult(null);
    setShowRules(false);
  }

  const closeRules = useCallback(() => setShowRules(false), []);

  let screen;
  if (!view) {
    screen = (
      <Home
        nick={nick}
        minFan={cleanMinFan(minFan)}
        initialCode={invite}
        busy={online.busy}
        onNick={(v) => setNick(v.slice(0, NICK_MAX))}
        onMinFan={(v) => setMinFan(String(v))}
        onSolo={() => {
          online.leave();
          setHiddenResult(null);
          solo.start(cleanNick(nick) || 'Tu', cleanMinFan(minFan));
        }}
        onCreate={() => online.create(cleanNick(nick) || 'Jogador', cleanMinFan(minFan))}
        onJoin={(code) => online.join(code, cleanNick(nick) || 'Jogador')}
        onCancel={online.leave}
      />
    );
  } else if (!playing) {
    screen = <Lobby table={table!} onStart={online.start} onMinFan={online.setMinFan} />;
  } else {
    screen = (
      <Table
        key={view.hid}
        view={view}
        hints={hints}
        resultHidden={resultHidden}
        onShowResult={() => setHiddenResult(null)}
        send={solo.view ? solo.send : online.send}
      />
    );
  }

  return (
    <>
      <TileSprite />
      <div className="mx-auto flex max-w-[1120px] flex-col gap-3">
        <TopBar
          inGame={!!view}
          hints={hints}
          sound={sound}
          onRules={() => setShowRules(true)}
          onHints={() => setHints(hints ? 'off' : 'on')}
          onSound={() => setSound(sound ? 'off' : 'on')}
          onLeave={leave}
        />
        {table && online.reconnecting && (
          <p role="status" className="rounded-[10px] border border-gold-dim bg-inset px-3 py-2 text-center text-[13px] text-gold">
            A restabelecer a ligação…
          </p>
        )}
        <main className="flex flex-col gap-3">{screen}</main>
      </div>

      {showRules ? (
        <RulesModal onClose={closeRules} />
      ) : (
        playing && view.phase === 'end' && view.result && !resultHidden && (
          <ResultModal
            key={view.hid}
            view={view}
            canContinue={!!solo.view || !!table?.isHost}
            onNext={solo.view ? solo.nextHand : online.nextHand}
            onHide={() => setHiddenResult(view.hid)}
            onFinish={solo.view ? leave : online.toLobby}
          />
        )
      )}
      <Toaster />
    </>
  );
}
