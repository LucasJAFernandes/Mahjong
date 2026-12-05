import { createApp } from './app';

const server = createApp();

server.httpServer.listen(server.config.port, () => {
  console.log(`Mahjong Mesa a correr em http://localhost:${server.config.port}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    void server.close().then(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  });
}
