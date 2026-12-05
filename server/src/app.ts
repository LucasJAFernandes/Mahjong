import { existsSync } from 'node:fs';
import { createServer, type IncomingMessage } from 'node:http';
import path from 'node:path';
import compression from 'compression';
import express from 'express';
import helmet from 'helmet';
import { Server } from 'socket.io';
import { loadConfig, type Config } from './config';
import { registerSockets, type GameServer } from './sockets';

function originAllowed(req: IncomingMessage, config: Config) {
  const origin = req.headers.origin;
  if (!origin || config.allowedOrigins.has(origin)) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

export function createApp(overrides: Partial<Config> = {}) {
  const config = loadConfig(overrides);
  const app = express();
  app.disable('x-powered-by');
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          fontSrc: ["'self'", 'data:'],
          imgSrc: ["'self'", 'data:'],
          upgradeInsecureRequests: null,
        },
      },
    }),
  );
  app.use(compression());

  const httpServer = createServer(app);
  const io: GameServer = new Server(httpServer, {
    maxHttpBufferSize: 4096,
    serveClient: false,
    cors: { origin: [...config.allowedOrigins] },
    allowRequest: (req, done) => done(null, originAllowed(req, config)),
  });
  const game = registerSockets(io, config);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, tables: game.tables.size, players: io.engine.clientsCount });
  });

  // em produção o mesmo servidor entrega o site
  const index = path.join(config.clientDist, 'index.html');
  if (existsSync(index)) {
    // os ficheiros em /assets têm nomes únicos: podem ficar em cache um ano
    app.use('/assets', express.static(path.join(config.clientDist, 'assets'), { immutable: true, maxAge: '1y' }));
    app.use('/assets', (_req, res) => void res.sendStatus(404));
    app.use(express.static(config.clientDist));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
      res.sendFile(index);
    });
  }

  return {
    app,
    io,
    httpServer,
    config,
    async close() {
      game.closeAll();
      await io.close();
    },
  };
}
