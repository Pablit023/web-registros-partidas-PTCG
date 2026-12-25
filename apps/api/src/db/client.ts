// Conexión a PostgreSQL. En producción, y siempre que haya DATABASE_URL, es un servidor de verdad; en
// desarrollo y en los tests puede ser PGlite, que es PostgreSQL dentro del propio proceso, para no
// tener que instalar nada.

import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { sql } from 'drizzle-orm';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { migrate as migratePg } from 'drizzle-orm/node-postgres/migrator';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import { migrate as migratePglite } from 'drizzle-orm/pglite/migrator';
import pg from 'pg';
import * as schema from './schema';

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

export interface Database {
  db: Db;
  close: () => Promise<void>;
}

// Vale tanto para src/db/ como para dist/: las migraciones están en apps/api/drizzle.
const MIGRATIONS = resolve(
  import.meta.dirname,
  import.meta.filename.endsWith('.ts') ? '../../drizzle' : '../drizzle',
);

/** Se conecta a la base de datos y aplica las migraciones que falten. `dir` null: en memoria. */
export async function openDatabase(options: {
  url: string | null;
  dir: string | null;
}): Promise<Database> {
  if (options.url) {
    const pool = new pg.Pool({
      connectionString: options.url,
      max: 10,
      connectionTimeoutMillis: 10_000,
      // Ninguna consulta de la app tarda tanto: así una muy lenta no se queda con la conexión.
      statement_timeout: 15_000,
    });
    // Sin esto, una conexión en reposo que se corta tumbaría el proceso.
    pool.on('error', () => undefined);
    const db = drizzlePg(pool, { schema });
    await migratePg(db, { migrationsFolder: MIGRATIONS });
    return { db, close: () => pool.end() };
  }
  if (options.dir) mkdirSync(options.dir, { recursive: true });
  const client = await PGlite.create(options.dir ?? undefined);
  const db = drizzlePglite(client, { schema });
  await migratePglite(db, { migrationsFolder: MIGRATIONS });
  return { db, close: () => client.close() };
}

export async function ping(db: Db): Promise<void> {
  await db.execute(sql`select 1`);
}
