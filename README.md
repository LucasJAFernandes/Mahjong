# Mahjong Mesa

Hong Kong Mahjong with 144 tiles, bots, and online tables.
Built with **React + Tailwind** (client), **Express + Socket.IO** (server), and **Tauri** (desktop app).

## Getting started

You need [Node.js](https://nodejs.org) 22.12 or later.

```bash
npm install
npm run dev          # opens http://localhost:5173
```

| Command | Description |
| --- | --- |
| `npm run dev` | Run the server and website in development mode |
| `npm test` | Run the game rules and server tests |
| `npm run typecheck` | Check TypeScript types |
| `npm run build` | Build the website and server |
| `npm start` | Run the production server at http://localhost:3001 |
| `npm run desktop:dev` | Run the desktop app in development mode (requires Rust) |
| `npm run desktop:build` | Build an installer for your current platform (requires Rust) |

## 1. Deploy the website

The same server serves the website and online tables, so you only need to deploy one service.

### Render

1. Push this project to a GitHub repository.
2. In [Render](https://render.com), choose **New → Blueprint**, connect the repository, and confirm the service. The deployment is configured in `render.yaml`.
3. When the deployment finishes, Render gives you a URL such as `https://your-app.onrender.com`. Check that `https://your-app.onrender.com/api/health` returns `{"ok":true,...}`.

On Render's free plan, the server [spins down after 15 minutes without traffic](https://render.com/docs/free). The next request can take about a minute, and active tables are lost when the service restarts or is redeployed.

### Other hosts (Railway, Fly.io, VPS, etc.)

A `Dockerfile` is included:

```bash
docker build -t mahjong-mesa .
docker run -p 3001:3001 mahjong-mesa
```

The host must support **WebSockets** and run **a single server instance**, because tables are stored in memory.

## 2. Desktop releases

The installed app can play against bots offline. To use online tables, the build needs the URL of your deployed server in `VITE_SERVER_URL`.

### Build and publish installers with GitHub Actions

The `Desktop releases` workflow builds desktop installers for **Windows, macOS, and Linux** and attaches them to a published GitHub Release.

1. In your GitHub repository, open **Settings → Secrets and variables → Actions → Variables** and add `VITE_SERVER_URL` with your deployed website URL, for example `https://your-app.onrender.com`. The installed app's online mode will be unavailable if this variable is empty.
2. Make sure the app version in `client/src-tauri/tauri.conf.json` matches the version tag you plan to publish, such as `1.0.0` and `v1.0.0`.
3. Push the version tag:
   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```
4. GitHub Actions builds the installers and publishes them under the repository's **Releases** page. Check the workflow run if a release or an installer is missing.

You can also run the workflow manually from **Actions → Desktop releases → Run workflow**.

### Build locally

Install the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) and create `client/.env.local`:

```env
VITE_SERVER_URL=https://your-app.onrender.com
```

Then run `npm run desktop:build`. Installers are written to `client/src-tauri/target/release/bundle/`.

### Mobile

The website works in mobile browsers. Tauri can also build [Android and iOS apps](https://v2.tauri.app/start/prerequisites/#configure-for-mobile-targets), but mobile builds have **not been tested**. iOS builds require macOS.

## Before publishing

- Change the Tauri `identifier` in `client/src-tauri/tauri.conf.json` from `com.mahjongmesa.jogo` to your own. Store identifiers usually cannot be changed after publishing.
- Confirm the product name and version in the same file. The version must match the release tag.
- Unsigned installers show security warnings on Windows and macOS. Code signing can reduce these warnings; see the [Tauri distribution guide](https://v2.tauri.app/distribute/).
- App stores require developer accounts and generally require a privacy policy.

## Server configuration

All environment variables are optional:

| Variable | Purpose |
| --- | --- |
| `PORT` | Server port (default: `3001`) |
| `ALLOWED_ORIGINS` | Comma-separated extra origins when the website is hosted on a different domain |
| `CLIENT_DIST` | Path to the built website if it is stored somewhere else |

## Project structure

```text
shared/              Game rules, scoring, bots, and shared messages
server/src/          Express + Socket.IO online tables
client/src/          React + Tailwind interface
client/src-tauri/    Desktop and mobile app
.github/workflows/   Tests and desktop release builds
```

## What changed from the original HTML game

The look, rules, and scoring are preserved.

- **Online play:** the original relied on claude.ai rooms, which are not available outside that service. This version has its own server.
- **Private hands:** the server runs the game and sends each player only their own hand; clients do not receive the full game state.
- **Reconnects:** refreshing can restore your seat. If a player disconnects, a bot takes over after 8 seconds; if the host leaves, another player becomes host.
- **Invites:** the copy-invite button creates a link containing the table code.
- **Offline assets:** fonts are bundled with the app.
- **Saved preferences:** sound, hints, and minimum fan settings are remembered.

## Known limitations

- Online tables use the host's selected variant, so all players use the same rules and theme. Chinese (MCR) applies its 8-fan minimum, MCR scoring patterns, and settlement in solo and online games. Japanese Mahjong is not implemented yet.
- Tables are stored in memory, so a server restart ends active games.
- There are no accounts or leaderboards.
- If a connected player does not act on their turn, the table waits for them.

## License

The project code is available under the [MIT License](LICENSE).

The Inter and Noto Serif SC fonts are separately licensed under the [SIL Open Font License](client/src/assets/fonts/OFL.txt). Third-party dependencies retain their own licenses.
