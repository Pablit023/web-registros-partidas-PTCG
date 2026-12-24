import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { unauthorized } from '../http/errors';
import type { Auth } from './auth';

/** Lo que la web sabe de quien ha entrado. */
export const userSchema = z.object({ id: z.uuid(), username: z.string(), email: z.string() });
export type SessionUser = z.infer<typeof userSchema>;

declare module 'fastify' {
  interface FastifyRequest {
    /** Quien ha entrado. Solo existe en las rutas que cuelgan de `privateRoutes`. */
    user: SessionUser;
  }
}

/** Quién hace la petición, según su cookie de sesión, o null si no ha entrado. */
export async function readUser(auth: Auth, request: FastifyRequest): Promise<SessionUser | null> {
  const { cookie } = request.headers;
  if (!cookie) return null;
  const session = await auth.api.getSession({ headers: new Headers({ cookie }) });
  if (!session) return null;
  const { id, email, displayUsername, name } = session.user;
  return { id, email, username: displayUsername ?? name };
}

/**
 * Exige haber entrado en todas las rutas de `app`. Se pone una vez al grupo entero, para que una ruta
 * nueva no pueda quedarse abierta por olvido.
 */
export function requireUser(app: FastifyInstance, auth: Auth): void {
  app.decorateRequest('user', null as unknown as SessionUser);
  app.addHook('onRequest', async (request) => {
    const user = await readUser(auth, request);
    if (!user) throw unauthorized();
    request.user = user;
  });
}
