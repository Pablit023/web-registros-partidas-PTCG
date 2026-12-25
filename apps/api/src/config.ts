// Configuración de la API, leída de las variables de entorno y comprobada al arrancar: si falta algo
// o no vale, la API no arranca. Los secretos solo entran por aquí.

import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().int().min(0).max(65_535).default(3001),
  /** La dirección con la que se abre la web. Solo se aceptan cambios que vengan de ella. */
  APP_URL: z.url({ protocol: /^https?$/ }).default('http://localhost:5173'),
  /** PostgreSQL. Sin ella, en desarrollo se usa una base de datos incrustada en DATA_DIR. */
  DATABASE_URL: z.string().optional(),
  DATA_DIR: z.string().default(resolve(import.meta.dirname, '../../../datos')),
  /** La web compilada, para servirla desde la API. En producción, la de apps/web/dist. */
  WEB_DIR: z.string().optional(),
  /** Firma las sesiones y los enlaces de los correos. Al menos 32 caracteres al azar. */
  AUTH_SECRET: z.string().min(32).optional(),
  /** Servidor de correo, como smtps://usuario:clave@servidor:465. Sin él, salen por la consola. */
  SMTP_URL: z.url({ protocol: /^smtps?$/ }).optional(),
  MAIL_FROM: z.string().default('PokeHub <no-reply@localhost>'),
  /** A quién avisar de errores del servidor y de muchos intentos sospechosos. */
  ALERT_EMAIL: z.email().optional(),
  /**
   * Cuántos proxies de confianza hay delante de la API. De X-Forwarded-For solo se cree lo que ponen
   * ellos: lo demás lo escribe quien llama, y le serviría para saltarse los límites de intentos.
   */
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
});

/** Igual de lejos desde src/ que desde dist/. */
const WEB_DIST = resolve(import.meta.dirname, '../../web/dist');

export interface Config {
  env: 'development' | 'test' | 'production';
  host: string;
  port: number;
  appUrl: string;
  databaseUrl: string | null;
  dataDir: string;
  webDir: string | null;
  trustedProxies: number;
  authSecret: string;
  smtpUrl: string | null;
  mailFrom: string;
  alertEmail: string | null;
}

export class ConfigError extends Error {}

export function loadConfig(source: Record<string, string | undefined> = process.env): Config {
  // Una variable vacía cuenta como no puesta.
  const env = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ''));
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    // Se nombra la variable, pero nunca su valor.
    const names = parsed.error.issues.map((issue) => issue.path.join('.')).join(', ');
    throw new ConfigError(`Configuración no válida: revisa ${names}.`);
  }
  const values = parsed.data;
  if (values.NODE_ENV === 'production') {
    if (!values.DATABASE_URL) throw new ConfigError('En producción hace falta DATABASE_URL.');
    if (!values.AUTH_SECRET) throw new ConfigError('En producción hace falta AUTH_SECRET.');
    if (!values.SMTP_URL) throw new ConfigError('En producción hace falta SMTP_URL.');
    if (!values.APP_URL.startsWith('https://') && new URL(values.APP_URL).hostname !== 'localhost')
      throw new ConfigError('En producción APP_URL tiene que ser https.');
  }
  return {
    env: values.NODE_ENV,
    host: values.HOST,
    port: values.PORT,
    appUrl: new URL(values.APP_URL).origin,
    databaseUrl: values.DATABASE_URL ?? null,
    dataDir: values.DATA_DIR,
    webDir: values.WEB_DIR ?? (values.NODE_ENV === 'production' ? WEB_DIST : null),
    trustedProxies: values.TRUST_PROXY,
    authSecret: values.AUTH_SECRET ?? developmentSecret(values.NODE_ENV, values.DATA_DIR),
    smtpUrl: values.SMTP_URL ?? null,
    mailFrom: values.MAIL_FROM,
    alertEmail: values.ALERT_EMAIL ?? null,
  };
}

/** En desarrollo el secreto se inventa la primera vez y se guarda, para no perder la sesión al reiniciar. */
function developmentSecret(env: string, dataDir: string): string {
  const secret = randomBytes(32).toString('hex');
  if (env === 'test') return secret;
  const file = join(dataDir, 'secreto-desarrollo');
  mkdirSync(dataDir, { recursive: true });
  try {
    // Con «wx» solo se escribe si no existe.
    writeFileSync(file, secret, { mode: 0o600, flag: 'wx' });
    return secret;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    return readFileSync(file, 'utf8');
  }
}
