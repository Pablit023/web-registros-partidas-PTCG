// Configuración de la API, leída de las variables de entorno y comprobada al arrancar: si falta algo
// o no vale, la API no arranca. Los secretos solo entran por aquí.

import { resolve } from 'node:path';
import { z } from 'zod';

const flag = z.enum(['true', 'false']).transform((value) => value === 'true');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().int().min(0).max(65_535).default(3001),
  /** La dirección con la que se abre la web. Solo se aceptan cambios que vengan de ella. */
  APP_URL: z.url({ protocol: /^https?$/ }).default('http://localhost:5173'),
  /** PostgreSQL. Sin ella, en desarrollo se usa una base de datos incrustada en DATA_DIR. */
  DATABASE_URL: z.string().optional(),
  DATA_DIR: z.string().default(resolve(import.meta.dirname, '../../../datos')),
  /** Si la API está detrás de un proxy de confianza que pone la IP real en X-Forwarded-For. */
  TRUST_PROXY: flag.default(false),
});

export interface Config {
  env: 'development' | 'test' | 'production';
  host: string;
  port: number;
  appUrl: string;
  databaseUrl: string | null;
  dataDir: string;
  trustProxy: boolean;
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
    trustProxy: values.TRUST_PROXY,
  };
}
