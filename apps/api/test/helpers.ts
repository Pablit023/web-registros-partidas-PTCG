import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import pg from 'pg';
import { type AppOptions, buildApp } from '../src/app';
import type { Mail } from '../src/auth/mailer';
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

/** Una persona usando la web: guarda sus cookies y manda el origen correcto. */
export class Client {
  private cookies = new Map<string, string>();

  constructor(
    private readonly t: TestApp,
    readonly username: string = '',
  ) {}

  get email(): string {
    return `${this.username.toLowerCase()}@example.com`;
  }

  async send(method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, payload?: object) {
    const response = await this.t.app.inject({
      method,
      url: `/api/v1${path}`,
      headers: {
        origin: APP_URL,
        cookie: [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; '),
      },
      payload,
    });
    for (const cookie of response.cookies) {
      if (cookie.maxAge === 0) this.cookies.delete(cookie.name);
      else this.cookies.set(cookie.name, encodeURIComponent(cookie.value));
    }
    return response;
  }

  get = (path: string) => this.send('GET', path);
  post = (path: string, payload: object = {}) => this.send('POST', path, payload);
  put = (path: string, payload: object) => this.send('PUT', path, payload);
  patch = (path: string, payload: object) => this.send('PATCH', path, payload);
  delete = (path: string) => this.send('DELETE', path);
}

export const PASSWORD = 'una clave de prueba';

/** El código del último correo que le llegó a alguien. */
export function lastToken(t: TestApp, email: string): string {
  const mail = t.mails.findLast((m) => m.to === email);
  const token = mail?.text.match(/#token=(\S+)/)?.[1];
  if (!token) throw new Error(`No hay ningún código para ${email}`);
  return decodeURIComponent(token);
}

/** Crea una cuenta, verifica su correo y entra. */
export async function signedIn(t: TestApp, username: string): Promise<Client> {
  const client = new Client(t, username);
  const { email } = client;
  await client.post('/auth/sign-up', { email, username, password: PASSWORD });
  await client.post('/auth/verify-email', { token: lastToken(t, email) });
  const response = await client.post('/auth/sign-in', { email, password: PASSWORD });
  if (response.statusCode !== 200) throw new Error(`No se pudo entrar: ${response.body}`);
  return client;
}

export interface TestApp {
  mails: Mail[];
  app: FastifyInstance;
  database: Database;
  close: () => Promise<void>;
}

export function testConfig(overrides: Partial<Config> = {}): Config {
  return { ...loadConfig({ NODE_ENV: 'test', APP_URL }), ...overrides };
}

export async function testApp(
  options: {
    config?: Partial<Config>;
    requestsPerMinute?: number;
    limitFactor?: number;
    logStream?: AppOptions['logStream'];
  } = {},
): Promise<TestApp> {
  const database = await testDatabase();
  const mails: Mail[] = [];
  const app = await buildApp({
    config: testConfig(options.config),
    db: database.db,
    requestsPerMinute: options.requestsPerMinute ?? 100_000,
    limitFactor: options.limitFactor ?? 1000,
    sendMail: async (mail) => void mails.push(mail),
    logStream: options.logStream,
    isBreached: async (password) => password === 'contraseña-filtrada',
  });
  return {
    mails,
    app,
    database,
    close: async () => {
      await app.close();
      await database.close();
    },
  };
}
