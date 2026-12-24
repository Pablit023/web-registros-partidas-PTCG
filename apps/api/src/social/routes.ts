// Amigos y búsqueda de personas, bajo /me: todas las rutas son de quien ha entrado.

import { USERNAME_MAX, USERNAME_MIN, USERNAME_PATTERN } from '@pokehub/domain/account';
import { SEARCH_MIN } from '@pokehub/domain/social';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import type { Db } from '../db/client';
import { limitAttempts } from '../http/limiter';
import {
  acceptFriend,
  blockPerson,
  listPeople,
  removeFriend,
  requestFriend,
  searchPeople,
  setSearchable,
  unblockPerson,
} from './people';

export const usernameSchema = z
  .string()
  .min(USERNAME_MIN)
  .max(USERNAME_MAX)
  .regex(USERNAME_PATTERN);

const usernames = z.array(z.string());
const person = z.object({
  username: z.string(),
  relation: z.enum(['none', 'received', 'sent', 'friends']),
});
const people = z.object({
  friends: usernames,
  received: usernames,
  sent: usernames,
  blocked: usernames,
  searchable: z.boolean(),
});

const byUser = (request: FastifyRequest) => request.user.id;

export async function peopleRoutes(
  app: FastifyInstance,
  { db, limitFactor }: { db: Db; limitFactor: number },
): Promise<void> {
  const routes = app.withTypeProvider<ZodTypeProvider>();
  const params = z.object({ username: usernameSchema });
  const response = { 200: people };

  // Cada cambio devuelve cómo queda la lista, para no tener que pedirla otra vez.
  const change =
    (work: (db: Db, me: string, username: string) => Promise<void>) =>
    async (request: { user: { id: string }; params: { username: string } }) => {
      await work(db, request.user.id, request.params.username);
      return listPeople(db, request.user.id);
    };

  routes.get('/people', { schema: { response } }, (request) => listPeople(db, request.user.id));

  routes.get(
    '/people/search',
    {
      onRequest: limitAttempts(60 * limitFactor, 1, byUser),
      schema: {
        querystring: z.object({ q: z.string().trim().min(SEARCH_MIN).max(USERNAME_MAX) }),
        response: { 200: z.object({ people: z.array(person) }) },
      },
    },
    async (request) => ({ people: await searchPeople(db, request.user.id, request.query.q) }),
  );

  routes.put(
    '/people/settings',
    { schema: { body: z.object({ searchable: z.boolean() }), response } },
    async (request) => {
      await setSearchable(db, request.user.id, request.body.searchable);
      return listPeople(db, request.user.id);
    },
  );

  routes.put(
    '/friends/:username',
    { onRequest: limitAttempts(60 * limitFactor, 60, byUser), schema: { params, response } },
    change(requestFriend),
  );
  routes.post('/friends/:username/accept', { schema: { params, response } }, change(acceptFriend));
  routes.delete('/friends/:username', { schema: { params, response } }, change(removeFriend));
  routes.put('/blocks/:username', { schema: { params, response } }, change(blockPerson));
  routes.delete('/blocks/:username', { schema: { params, response } }, change(unblockPerson));
}
