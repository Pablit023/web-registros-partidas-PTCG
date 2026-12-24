import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import pg from 'pg';
import { buildApp } from '../src/app';
import { type Config, loadConfig } from '../src/config';
import { type Database, openDatabase } from '../src/db/client';

export const APP_URL = 'http://localhost:5173';

/**
 * Una base de datos vacía para un archivo de tests: en TEST_DATABASE_URL (la CI usa un PostgreSQL de
 * verdad) o, sin ella, PGlite en memoria.
 */
export async function testDatabase(): Promise<Database> {
  const adminUrl = process.env.TEST_DATABASE_URL;
  if (!adminUrl) return openDatabase({ url: null, dir: null });
  const name = `test_${randomUUID().replaceAll('-', '')}`;
  const admin = new pg.Client({ connectionString: adminUrl });
  await admin.connect();
  await admin.query(`create database ${name}`);
  const url = new URL(adminUrl);
  url.pathname = `/${name}`;
  const database = await openDatabase({ url: url.href, dir: null });
  return {
    db: database.db,
    close: async () => {
      await database.close();
      await admin.query(`drop database ${name}`);
      await admin.end();
    },
  };
}

export interface TestApp {
  app: FastifyInstance;
  database: Database;
  close: () => Promise<void>;
}

export function testConfig(overrides: Partial<Config> = {}): Config {
  return { ...loadConfig({ NODE_ENV: 'test', APP_URL }), ...overrides };
}

export async function testApp(
  options: { config?: Partial<Config>; requestsPerMinute?: number } = {},
): Promise<TestApp> {
  const database = await testDatabase();
  const app = await buildApp({
    config: testConfig(options.config),
    db: database.db,
    requestsPerMinute: options.requestsPerMinute ?? 100_000,
  });
  return {
    app,
    database,
    close: async () => {
      await app.close();
      await database.close();
    },
  };
}
