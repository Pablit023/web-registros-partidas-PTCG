import { join } from 'node:path';
import { buildApp } from './app';
import { ConfigError, loadConfig } from './config';
import { cleanUp } from './db/cleanup';
import { openDatabase } from './db/client';

const CLEAN_EVERY = 60 * 60 * 1000;

async function start() {
  const config = loadConfig();
  const database = await openDatabase({
    url: config.databaseUrl,
    dir: join(config.dataDir, 'pokehub-db'),
  });
  const app = await buildApp({ config, db: database.db });

  const clean = () =>
    cleanUp(database.db).catch((err: unknown) => app.log.error({ err }, 'no se pudo limpiar'));
  void clean();
  setInterval(() => void clean(), CLEAN_EVERY).unref();

  let closing = false;
  const stop = async () => {
    if (closing) return;
    closing = true;
    await app.close();
    await database.close();
    process.exit(0);
  };
  process.on('SIGINT', () => void stop());
  process.on('SIGTERM', () => void stop());

  await app.listen({ host: config.host, port: config.port });
  console.log(`API lista en http://${config.host}:${config.port}`);
}

start().catch((error: unknown) => {
  console.error(error instanceof ConfigError ? error.message : error);
  process.exit(1);
});
