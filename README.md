# 麻 Mahjong Mesa

Mahjong de Hong Kong com 144 peças, bots e mesas online.
**React + Tailwind** (interface), **Express + Socket.IO** (servidor) e **Tauri** (app instalável).

## Começar

Precisas do [Node.js](https://nodejs.org) 22.12 ou mais recente.

```bash
npm install
npm run dev          # abre http://localhost:5173
```

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor e site em modo de desenvolvimento |
| `npm test` | Testes das regras e do servidor |
| `npm run typecheck` | Verifica os tipos |
| `npm run build` | Compila o site e o servidor |
| `npm start` | Corre a versão compilada em http://localhost:3001 |
| `npm run desktop:dev` | App de desktop em desenvolvimento (precisa de Rust) |
| `npm run desktop:build` | Cria o instalador para o teu sistema (precisa de Rust) |

## 1. Publicar o site

O mesmo servidor entrega o site e as mesas online, por isso só publicas uma coisa.

### Render (tem plano grátis)

1. Cria um repositório no GitHub e envia a pasta do projeto:
   ```bash
   git init -b main
   git add .
   git commit -m "Mahjong Mesa"
   git remote add origin https://github.com/O_TEU_UTILIZADOR/mahjong-mesa.git
   git push -u origin main
   ```
2. Em [render.com](https://render.com) escolhe **New → Blueprint**, liga o repositório e confirma. O ficheiro `render.yaml` já tem a configuração.
3. No fim recebes um endereço `https://….onrender.com`. É o teu jogo publicado.

No plano grátis o servidor [adormece após 15 minutos sem tráfego](https://render.com/docs/free) e o acesso seguinte demora cerca de um minuto. As mesas abertas perdem-se quando isso acontece ou quando publicas uma versão nova.

### Outros alojamentos (Railway, Fly.io, VPS…)

Há um `Dockerfile` pronto:

```bash
docker build -t mahjong-mesa .
docker run -p 3001:3001 mahjong-mesa
```

O alojamento tem de suportar **WebSockets** e correr **uma única instância**, porque as mesas ficam em memória.

## 2. Publicar a app de desktop

A app instalada joga contra bots sem internet. Para o online precisa de saber o endereço do teu site publicado: a variável `VITE_SERVER_URL`.

### Pelo GitHub (Windows, macOS e Linux de uma vez)

1. No repositório: **Settings → Secrets and variables → Actions → Variables** e cria `VITE_SERVER_URL` com o endereço do teu site.
2. **Settings → Actions → General → Workflow permissions**: escolhe *Read and write*.
3. Separador **Actions → App de desktop → Run workflow** (ou `git tag v1.0.0 && git push origin v1.0.0`).
4. Os instaladores aparecem em **Releases** como rascunho. Revê e publica.

### No teu computador

Instala os [pré-requisitos do Tauri](https://v2.tauri.app/start/prerequisites/), cria o ficheiro `client/.env.local`:

```
VITE_SERVER_URL=https://o-teu-jogo.onrender.com
```

e corre `npm run desktop:build`. O instalador fica em `client/src-tauri/target/release/bundle/`.

### Telemóvel

O site já funciona no browser do telemóvel. O Tauri também gera apps [Android e iOS](https://v2.tauri.app/start/prerequisites/#configure-for-mobile-targets) (`npm run tauri -w client -- android init`); os ícones já estão criados, mas essa parte **não foi testada**. iOS só se compila num Mac.

## Antes de publicar

- [ ] Muda o `identifier` em `client/src-tauri/tauri.conf.json` (`com.mahjongmesa.jogo`) para um teu. Nas lojas não se pode mudar depois.
- [ ] Confirma o nome e a versão no mesmo ficheiro.
- [ ] Instaladores sem assinatura mostram avisos no Windows e no macOS. Para os evitar é preciso [assinar o código](https://v2.tauri.app/distribute/).
- [ ] As lojas de apps exigem conta de programador e, em geral, uma política de privacidade.

## Configuração do servidor

Variáveis de ambiente (todas opcionais):

| Variável | Para quê |
| --- | --- |
| `PORT` | Porta (3001 por omissão) |
| `ALLOWED_ORIGINS` | Só se o site estiver noutro domínio que não o do servidor. Separados por vírgulas |
| `CLIENT_DIST` | Pasta do site compilado, se a mudares de sítio |

## Estrutura

```
shared/              Regras, pontuação, bots e mensagens (usado pelos dois lados)
server/src/          Express + Socket.IO: mesas online
client/src/          React + Tailwind: a interface
client/src-tauri/    App de desktop e telemóvel
.github/workflows/   Testes e criação dos instaladores
```

## O que mudou em relação ao ficheiro HTML

O aspeto, as regras e a pontuação mantêm-se.

- **Online:** o original usava as salas do claude.ai, que não existem fora de lá. Agora há um servidor próprio.
- **Sem batota fácil:** o servidor corre o jogo e cada pessoa só recebe a sua mão. Antes o estado completo chegava a todos os browsers.
- **Ligações:** recarregar a página devolve-te o lugar; se alguém cair, um bot joga por ele ao fim de 8 segundos; se o anfitrião sair, outra pessoa passa a anfitrião.
- **Convites:** o botão "Copiar convite" cria um link com o código da mesa.
- **Sem dependências de internet:** as fontes vão incluídas.
- **Pequenas correções:** ao "roubar o kong" a peça deixou de aparecer em duas mãos; "Tu ganhou!" passou a "Ganhaste!".
- As preferências de som, dicas e fan mínimo ficam guardadas.

## Limitações conhecidas

- As mesas vivem em memória: reiniciar o servidor termina os jogos.
- Não há contas nem classificações.
- Se alguém continuar ligado mas não jogar na sua vez, a mesa espera por essa pessoa (como no original).

## Licenças

O código deste projeto está disponível sob a licença [MIT](LICENSE).

As fontes Inter e Noto Serif SC têm licença própria, a [SIL Open Font License](client/src/assets/fonts/OFL.txt). As dependências de terceiros mantêm as respetivas licenças.
