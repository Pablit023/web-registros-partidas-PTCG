// Los datos de quien ha entrado, bajo /me. Lo que es de otra persona no existe para estas rutas.

import type { Change } from '@pokehub/domain/sync';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import type { Db } from '../db/client';
import { notFound } from '../http/errors';
import { changesSchema, rowId, settingsSchema, tableName } from './schemas';
import { applyChanges, ensureAccount, listRows, readRow, readState } from './store';

/** Una partida con su log puede ser grande, y en una petición caben varias. */
const CHANGES_LIMIT = 5 * 1024 * 1024;

const isUuid = (value: string) => z.uuid().safeParse(value).success;

export async function dataRoutes(app: FastifyInstance, { db }: { db: Db }): Promise<void> {
  const routes = app.withTypeProvider<ZodTypeProvider>();
  app.addHook('preHandler', (request) => ensureAccount(db, request.user));

  routes.get(
    '/state',
    {
      schema: {
        response: { 200: z.object({ revision: z.number(), settings: settingsSchema }) },
      },
    },
    (request) => readState(db, request.user.id),
  );

  routes.get(
    '/data/:table',
    {
      schema: {
        params: z.object({ table: tableName }),
        querystring: z.object({
          limit: z.coerce.number().int().min(1).max(500).default(200),
          after: rowId.optional(),
        }),
      },
    },
    async (request) => {
      const { table } = request.params;
      const { limit, after } = request.query;
      if (after !== undefined && table !== 'profiles' && !isUuid(after)) throw notFound();
      return listRows(db, request.user.id, table, limit, after);
    },
  );

  routes.get(
    '/data/:table/:id',
    { schema: { params: z.object({ table: tableName, id: rowId }) } },
    async (request) => {
      const { table, id } = request.params;
      if (table !== 'profiles' && !isUuid(id)) throw notFound();
      const row = await readRow(db, request.user.id, table, id);
      if (!row) throw notFound();
      return row;
    },
  );

  routes.post(
    '/changes',
    {
      bodyLimit: CHANGES_LIMIT,
      schema: {
        body: z.object({
          changes: changesSchema.refine((changes) =>
            changes.every((c) => c.op !== 'delete' || c.table === 'profiles' || isUuid(c.id)),
          ),
        }),
        response: { 200: z.object({ revision: z.number() }) },
      },
    },
    async (request) => ({
      revision: await applyChanges(db, request.user.id, request.body.changes as Change[]),
    }),
  );
}
