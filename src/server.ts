import { buildApp } from './app.js';
import { config } from './config.js';

const app = await buildApp();

async function closeServer(): Promise<void> {
  await app.close();
  process.exit(0);
}

process.on('SIGINT', () => {
  void closeServer();
});

process.on('SIGTERM', () => {
  void closeServer();
});

try {
  await app.listen({
    host: config.host,
    port: config.port,
    listenTextResolver: () => 'Server listening',
  });
} catch (error) {
  app.log.fatal({ err: error }, 'server_start_failed');
  process.exit(1);
}
