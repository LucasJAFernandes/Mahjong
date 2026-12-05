import { Button } from './Button';

interface Props {
  inGame: boolean;
  hints: boolean;
  sound: boolean;
  onRules: () => void;
  onHints: () => void;
  onSound: () => void;
  onLeave: () => void;
}

export function TopBar({ inGame, hints, sound, onRules, onHints, onSound, onLeave }: Props) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5 font-serif text-xl font-black tracking-[.02em]">
        <span aria-hidden="true" className="grid h-[34px] w-[30px] place-items-center rounded-md bg-ivory text-lg text-lacquer shadow-[0_3px_0_var(--color-jade)]">
          麻
        </span>
        <span>Mahjong Mesa</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Button small onClick={onRules}>Regras</Button>
        {inGame && (
          <Button small variant={hints ? 'active' : 'default'} aria-pressed={hints} onClick={onHints}>
            Dicas {hints ? 'ligadas' : 'desligadas'}
          </Button>
        )}
        <Button small variant={sound ? 'active' : 'default'} aria-pressed={sound} onClick={onSound}>
          Som {sound ? 'ligado' : 'mudo'}
        </Button>
        {inGame && <Button small onClick={onLeave}>Sair</Button>}
      </div>
    </header>
  );
}
