import { CODE_LENGTH, NICK_MAX, cleanCode } from '@mahjong/shared';
import { useState, type FormEvent } from 'react';
import { ONLINE_AVAILABLE } from '../lib/env';
import { toast } from '../lib/toast';
import { Button } from './Button';
import { Tile } from './Tile';

export const field = 'w-full rounded-[10px] border border-line bg-inset px-3 py-2.5 text-ink';

interface Props {
  nick: string;
  minFan: number;
  initialCode: string;
  busy: string | null;
  onNick: (v: string) => void;
  onMinFan: (v: number) => void;
  onSolo: () => void;
  onCreate: () => void;
  onJoin: (code: string) => void;
  onCancel: () => void;
}

export function Home(props: Props) {
  const [code, setCode] = useState(props.initialCode);
  const disabled = !!props.busy || !ONLINE_AVAILABLE;

  const join = (e: FormEvent) => {
    e.preventDefault();
    if (code.length !== CODE_LENGTH) return toast(`O código tem ${CODE_LENGTH} letras ou números.`);
    props.onJoin(code);
  };

  return (
    <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-stretch gap-[18px] max-[760px]:grid-cols-[minmax(0,1fr)]">
      <section className="relative flex min-h-[300px] flex-col justify-end gap-2.5 overflow-hidden rounded-[18px] border border-white/15 bg-[linear-gradient(160deg,var(--color-felt-light),var(--color-felt-deep))] px-[22px] pt-[26px] pb-[22px]">
        <div aria-hidden="true" className="absolute top-3.5 right-4 flex gap-2.5 [--tile-w:clamp(36px,8vw,58px)]">
          <Tile face={31} className="animate-float" />
          <Tile face={14} className="animate-float [animation-delay:-1.5s]" />
          <Tile face={27} className="animate-float [animation-delay:-3s]" />
        </div>
        <h1 className="text-[clamp(34px,7vw,56px)] leading-[1.02] tracking-[.01em]">
          Mahjong
          <br />
          de Hong Kong
        </h1>
        <p className="max-w-[46ch] text-[#cfe0d4]">
          Jogo completo com 144 peças, flores, kongs, fans e pagamentos. Joga contra bots ou cria uma mesa online com amigos.
        </p>
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-panel p-[18px]">
        <label className="flex flex-col gap-[5px]">
          <span className="label-caps">O teu nome</span>
          <input className={field} type="text" maxLength={NICK_MAX} autoComplete="off" placeholder="Ex.: Ana" value={props.nick} onChange={(e) => props.onNick(e.target.value)} />
        </label>
        <label className="flex flex-col gap-[5px]">
          <span className="label-caps">Fan mínimo para ganhar</span>
          <select className={field} value={props.minFan} onChange={(e) => props.onMinFan(Number(e.target.value))}>
            <option value={1}>1 fan (recomendado para aprender)</option>
            <option value={3}>3 fan (clássico de Hong Kong)</option>
          </select>
        </label>
        <Button variant="primary" onClick={props.onSolo}>Jogar contra 3 bots</Button>
        <div className="my-0.5 h-px bg-line" />
        <Button variant="gold" disabled={disabled} onClick={props.onCreate}>Criar mesa online</Button>
        <form className="flex flex-wrap items-center gap-2" onSubmit={join}>
          <input
            className={`${field} min-w-[120px] flex-1 text-center tracking-[.35em] uppercase`}
            type="text"
            maxLength={CODE_LENGTH}
            autoComplete="off"
            placeholder="CÓDIGO"
            aria-label="Código da mesa"
            value={code}
            onChange={(e) => setCode(cleanCode(e.target.value))}
          />
          <Button type="submit" disabled={disabled}>Entrar</Button>
        </form>
        {props.busy ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-gold" role="status">
            <span>{props.busy}</span>
            <Button small onClick={props.onCancel}>Cancelar</Button>
          </div>
        ) : (
          <p className="my-3 text-[12.5px] text-muted">
            {ONLINE_AVAILABLE
              ? 'Online: partilha o código com os amigos. As mesas têm até 4 pessoas e os lugares vazios são preenchidos por bots.'
              : 'Esta versão foi compilada sem servidor online. Podes jogar contra bots sem internet.'}
          </p>
        )}
      </section>
    </div>
  );
}
