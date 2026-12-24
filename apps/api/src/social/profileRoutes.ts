// Los perfiles. Es la única parte de los datos que se puede pedir sin haber entrado, y solo da lo que
// su dueño ha hecho público.

import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import type { Auth } from '../auth/auth';
import { readUser } from '../auth/session';
import type { Db } from '../db/client';
import { limitAttempts } from '../http/limiter';
import { readProfile } from './profile';
import { usernameSchema } from './routes';

const icons = z.array(z.string());

const profileSchema = z.object({
  username: z.string(),
  relation: z.enum(['none', 'received', 'sent', 'friends', 'me']).nullable(),
  history: z
    .object({
      wins: z.number(),
      losses: z.number(),
      ties: z.number(),
      games: z.array(
        z.object({
          playedAt: z.string(),
          result: z.enum(['win', 'loss', 'tie']).nullable(),
          deckName: z.string(),
          deckIcons: icons,
          opponentDeck: z.object({ name: z.string(), icons }).nullable(),
          wentFirst: z.boolean().nullable(),
          turns: z.number().nullable(),
        }),
      ),
    })
    .nullable(),
  deck: z
    .object({
      name: z.string(),
      icons,
      cards: z.array(
        z.object({
          count: z.number(),
          name: z.string(),
          set: z.string(),
          number: z.string(),
          category: z.enum(['pokemon', 'trainer', 'energy']),
        }),
      ),
    })
    .nullable(),
  wants: z.array(z.object({ id: z.string(), quantity: z.number(), notes: z.string() })).nullable(),
});

export async function profileRoutes(
  app: FastifyInstance,
  { db, auth, limitFactor }: { db: Db; auth: Auth; limitFactor: number },
): Promise<void> {
  app.withTypeProvider<ZodTypeProvider>().get(
    '/users/:username',
    {
      onRequest: limitAttempts(120 * limitFactor, 1),
      schema: {
        params: z.object({ username: usernameSchema }),
        querystring: z.object({ as: z.enum(['me', 'friends', 'public']).optional() }),
        response: { 200: profileSchema },
      },
    },
    async (request) => {
      const viewer = await readUser(auth, request);
      return readProfile(db, request.params.username, viewer?.id ?? null, request.query.as);
    },
  );
}
