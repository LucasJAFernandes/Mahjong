import { FANS, POINTS } from '@mahjong/shared';
import { useEffect, useState, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { Button } from './Button';
import { Overlay } from './Overlay';
import { Tiles } from './Tile';

const TABS = [
  ['jogar', 'Como jogar'],
  ['pecas', 'As peças'],
  ['fans', 'Fans e pontos'],
  ['dicas', 'Dicas'],
] as const;

type Tab = (typeof TABS)[number][0];

function Section({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <>
      <h3 className="mt-3.5 mb-1 text-[17px] text-gold">{title}</h3>
      {children}
    </>
  );
}

const text = 'text-[#d4e2d8] [&_li]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-1 [&_ul]:list-disc [&_ul]:pl-5';
const cell = 'border-b border-line px-2 py-[5px] text-left align-top';
const num = `${cell} font-bold whitespace-nowrap text-gold tabular-nums`;

function range(from: number, to: number) {
  return Array.from({ length: to - from }, (_, i) => from + i);
}

function TileGrid({ from, to }: { from: number; to: number }) {
  return (
    <div className="my-1.5 flex flex-wrap gap-0.5 [--tile-w:clamp(18px,4vw,27px)]">
      <Tiles faces={range(from, to)} />
    </div>
  );
}

function HowToPlay() {
  return (
    <>
      <Section title="Objetivo">
        <p>Formar uma mão de <b>4 grupos + 1 par</b> (14 peças). Um grupo é um <b>trio</b> (3 iguais, "pung") ou uma <b>sequência</b> (3 seguidas do mesmo naipe, "chow"). Um <b>kong</b> são 4 iguais e conta como um grupo.</p>
      </Section>
      <Section title="Preparação">
        <p>Usam-se 144 peças. Cada jogador recebe 13. O <b>banqueiro</b> (marcado com 庄, começa em Leste) tira primeiro e joga com 14. Flores e estações não fazem parte da mão: são mostradas ao lado e substituídas automaticamente por uma peça do fim do muro.</p>
      </Section>
      <Section title="A tua vez">
        <ol>
          <li>Tiras uma peça do muro.</li>
          <li>Se completas a mão, carrega em <b>Hu!</b> (auto-tirada).</li>
          <li>Senão, descartas uma peça: toca nela para a levantar e toca outra vez para a deitar fora.</li>
        </ol>
      </Section>
      <Section title="Reclamar um descarte">
        <p>Sempre que alguém descarta, tens cerca de 12 segundos para reclamar a peça se ela te serve:</p>
        <ul>
          <li><b>Hu</b>: completa a tua mão. Tem prioridade sobre tudo.</li>
          <li><b>Pung / Kong</b>: tens 2 ou 3 iguais. Qualquer jogador pode reclamar.</li>
          <li><b>Chow</b>: faz uma sequência. Só o jogador imediatamente a seguir a quem descartou.</li>
        </ul>
        <p>Ordem de prioridade: Hu, depois Pung/Kong, depois Chow. Depois de reclamares mostras o grupo e descartas uma peça (sem tirar do muro, exceto no kong).</p>
      </Section>
      <Section title="Kongs">
        <p>Podes fazer kong com 4 peças iguais na mão (fechado), reclamando um descarte com 3 iguais, ou juntando a 4.ª a um pung teu. Depois do kong tiras uma peça de substituição. Se alguém precisa dessa peça para ganhar quando fazes kong sobre um pung, pode "roubar o kong".</p>
      </Section>
      <Section title="Ganhar">
        <p>Precisas de pelo menos o <b>fan mínimo</b> da mesa (1 ou 3). Ganhas por <b>auto-tirada</b> (peça do muro) ou por <b>descarte</b> de outro jogador.</p>
      </Section>
      <Section title="Fim da mão e banqueiro">
        <p>Se o muro acabar (ficam 14 peças de reserva), a mão empata. O banqueiro repete se ganhar ou se houver empate; caso contrário o lugar de banqueiro passa ao jogador seguinte. Depois de os 4 jogadores serem banqueiros, o vento da ronda avança (Leste, Sul, Oeste, Norte).</p>
      </Section>
      <Section title="Pagamentos">
        <p>Cada fan tem um valor em pontos (ver "Fans e pontos"). Se ganhas por <b>descarte</b>, quem descartou paga tudo. Se ganhas por <b>auto-tirada</b>, cada um dos outros 3 paga metade. Se o banqueiro ganha ou paga, esse pagamento é dobrado. Todos começam com 1000 pontos.</p>
      </Section>
      <Section title="Vocabulário">
        <p><b>Hu</b> = ganhar · <b>Pung</b> = trio · <b>Chow</b> = sequência · <b>Kong</b> = quatro iguais · <b>Fan</b> = ponto de combinação.</p>
      </Section>
    </>
  );
}

function Pieces() {
  return (
    <>
      <Section title="Caracteres (万)"><TileGrid from={0} to={9} /></Section>
      <Section title="Círculos (筒)"><TileGrid from={9} to={18} /></Section>
      <Section title="Bambus (索)"><TileGrid from={18} to={27} /></Section>
      <Section title="Ventos">
        <p>Leste, Sul, Oeste, Norte. Só fazem trios e pares, nunca sequências.</p>
        <TileGrid from={27} to={31} />
      </Section>
      <Section title="Dragões">
        <p>Vermelho, verde e branco. Também só fazem trios e pares.</p>
        <TileGrid from={31} to={34} />
      </Section>
      <Section title="Flores e estações">
        <p>Valem fan se o número corresponder ao teu vento (Leste 1, Sul 2, Oeste 3, Norte 4). Não fazem parte da mão.</p>
        <TileGrid from={34} to={42} />
      </Section>
    </>
  );
}

function Fans() {
  return (
    <>
      <Section title="Combinações">
        <table className="w-full border-collapse text-[13px]">
          <tbody>
            {FANS.map(([name, fan, description]) => (
              <tr key={name}>
                <td className={num}>{fan} fan</td>
                <td className={cell}><b>{name}</b><br /><span className="text-muted">{description}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-[12.5px] text-muted">Os fans somam-se. O máximo é 13 (limite).</p>
      </Section>
      <Section title="Valor em pontos">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13px]">
            <tbody>
              <tr>{POINTS.map((_, i) => <th key={i} className={num}>{i}</th>)}</tr>
              <tr>{POINTS.map((p, i) => <td key={i} className={cell}>{p}</td>)}</tr>
            </tbody>
          </table>
        </div>
        <p className="text-[12.5px] text-muted">Linha de cima: fans. Linha de baixo: pontos.</p>
      </Section>
    </>
  );
}

function Tips() {
  return (
    <>
      <Section title="Para o primeiro jogo">
        <ul>
          <li>Escolhe um naipe e tenta juntar peças dele. Ventos e dragões do mesmo valor ajudam muito.</li>
          <li>Descarta primeiro ventos e dragões soltos, e peças isoladas nas pontas (1 e 9).</li>
          <li>Guarda pares: são o caminho mais rápido para trios.</li>
          <li>Olha para os descartes dos outros. Se alguém reclamou 4-5 de bambu, não largues 3 ou 6 de bambu.</li>
          <li>Peças que já saíram muitas vezes são mais seguras de descartar.</li>
        </ul>
      </Section>
      <Section title="Ajuda desta mesa">
        <ul>
          <li><b>Ponto dourado</b> numa peça: sugestão de descarte.</li>
          <li>Ao levantares uma peça vês a que peças ficas à espera se a descartares.</li>
          <li>Quando estás a uma peça de ganhar, a mesa mostra quais as que te servem.</li>
          <li>Podes desligar tudo no botão "Dicas".</li>
        </ul>
      </Section>
    </>
  );
}

const BODY: Record<Tab, () => ReactNode> = { jogar: HowToPlay, pecas: Pieces, fans: Fans, dicas: Tips };

export function RulesModal({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<Tab>('jogar');
  const Body = BODY[tab];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <Overlay label="Regras" onDismiss={onClose} className={text}>
      <div className="flex flex-wrap items-baseline justify-between gap-2.5">
        <h2 className="mb-1.5 text-2xl text-ink">Regras</h2>
        <Button small onClick={onClose}>Fechar</Button>
      </div>
      <div className="mt-2 mb-3 flex flex-wrap gap-1.5">
        {TABS.map(([id, label]) => (
          <Button key={id} small className={cx('text-ink', tab === id && 'text-gold!')} variant={tab === id ? 'active' : 'default'} onClick={() => setTab(id)}>
            {label}
          </Button>
        ))}
      </div>
      <Body />
    </Overlay>
  );
}
