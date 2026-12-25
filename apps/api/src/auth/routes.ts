// Las rutas de las cuentas. Better Auth tiene muchas más: aquí solo se abren las que usa la web, cada
// una con sus datos comprobados y su límite de intentos.

import {
  PASSWORD_MAX,
  PASSWORD_MIN,
  USERNAME_MAX,
  USERNAME_MIN,
  USERNAME_PATTERN,
} from '@pokehub/domain/account';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import type { Config } from '../config';
import type { Db } from '../db/client';
import { clientKey } from '../http/clientIp';
import { HttpError } from '../http/errors';
import { limitAttempts } from '../http/limiter';
import { deleteAccount } from './account';
import { type Auth, AUTH_PATH } from './auth';
import type { AccountMail } from './mailer';
import type { IsBreached } from './passwords';
import { readUser, userSchema } from './session';

const email = z.email().max(254);
const newPassword = z.string().min(PASSWORD_MIN).max(PASSWORD_MAX);
// Al entrar no se dice si la contraseña cumple las reglas, solo si es la buena.
const anyPassword = z.string().min(1).max(PASSWORD_MAX);
const token = z.string().min(1).max(2048);

const ok = { 200: z.object({ ok: z.literal(true) }) };
const OK = { ok: true as const };

export interface AuthRoutesOptions {
  auth: Auth;
  db: Db;
  config: Config;
  mail: AccountMail;
  isBreached: IsBreached;
  /** Multiplica los límites de intentos. Solo lo cambian los tests. */
  limitFactor: number;
}

export async function authRoutes(app: FastifyInstance, options: AuthRoutesOptions): Promise<void> {
  const { auth, db, config, mail, isBreached, limitFactor } = options;
  const routes = app.withTypeProvider<ZodTypeProvider>();

  const limit = (max: number, minutes: number, key?: (request: FastifyRequest) => string) =>
    limitAttempts(max * limitFactor, minutes, key);

  const byEmail = (request: FastifyRequest) =>
    (request.body as { email: string }).email.toLowerCase();
  const byEmailAndIp = (request: FastifyRequest) => `${byEmail(request)}|${clientKey(request)}`;

  /** Pasa la petición a Better Auth y copia sus cookies. Sus errores se quedan en un código. */
  async function forward(
    request: FastifyRequest,
    reply: FastifyReply,
    path: string,
    body?: object,
    query?: Record<string, string>,
  ): Promise<void> {
    const url = new URL(`${AUTH_PATH}${path}`, config.appUrl);
    for (const [key, value] of Object.entries(query ?? {})) url.searchParams.set(key, value);
    const headers = new Headers({ origin: config.appUrl });
    for (const name of ['cookie', 'accept-language', 'user-agent'] as const) {
      const value = request.headers[name];
      if (value) headers.set(name, value);
    }
    if (body) headers.set('content-type', 'application/json');
    const response = await auth.handler(
      new Request(url, {
        method: query ? 'GET' : 'POST',
        headers,
        body: body && JSON.stringify(body),
      }),
    );
    if (response.status >= 500) throw new Error('auth_failure');
    if (response.status >= 400) {
      const { code } = (await response.json().catch(() => ({}))) as { code?: string };
      throw new HttpError(response.status, ERRORS[code ?? ''] ?? 'invalid_data');
    }
    const cookies = response.headers.getSetCookie();
    if (cookies.length > 0) reply.header('set-cookie', cookies);
  }

  async function rejectBreached(password: string) {
    if (await isBreached(password)) throw new HttpError(400, 'password_breached');
  }

  routes.get(
    '/session',
    { schema: { response: { 200: z.object({ user: userSchema.nullable() }) } } },
    async (request) => ({ user: await readUser(auth, request) }),
  );

  routes.post(
    '/sign-up',
    {
      preHandler: limit(10, 60),
      schema: {
        body: z.object({
          email,
          username: z.string().min(USERNAME_MIN).max(USERNAME_MAX).regex(USERNAME_PATTERN),
          password: newPassword,
        }),
        response: ok,
      },
    },
    async (request, reply) => {
      const { username, password } = request.body;
      await rejectBreached(password);
      await forward(request, reply, '/sign-up/email', {
        email: request.body.email,
        password,
        username,
        displayUsername: username,
        name: username,
      });
      return OK;
    },
  );

  routes.post(
    '/sign-in',
    {
      // Por correo y dirección, para que nadie pueda dejar a otra persona sin entrar en su cuenta; y,
      // más alto, por correo y por dirección, para frenar a quien reparta los intentos.
      preHandler: [limit(10, 15, byEmailAndIp), limit(100, 15, byEmail), limit(50, 15)],
      schema: { body: z.object({ email, password: anyPassword }), response: ok },
    },
    async (request, reply) => {
      await forward(request, reply, '/sign-in/email', request.body);
      return OK;
    },
  );

  routes.post('/sign-out', { schema: { response: ok } }, async (request, reply) => {
    await forward(request, reply, '/sign-out', {});
    return OK;
  });

  routes.post(
    '/verify-email',
    {
      preHandler: limit(30, 15),
      schema: { body: z.object({ token }), response: ok },
    },
    async (request, reply) => {
      await forward(request, reply, '/verify-email', undefined, { token: request.body.token });
      return OK;
    },
  );

  routes.post(
    '/resend-verification',
    {
      preHandler: [limit(3, 15, byEmail), limit(10, 60)],
      schema: { body: z.object({ email }), response: ok },
    },
    async (request, reply) => {
      await forward(request, reply, '/send-verification-email', request.body);
      return OK;
    },
  );

  routes.post(
    '/request-password-reset',
    {
      preHandler: [limit(3, 15, byEmail), limit(10, 60)],
      schema: { body: z.object({ email }), response: ok },
    },
    async (request, reply) => {
      await forward(request, reply, '/request-password-reset', request.body);
      return OK;
    },
  );

  routes.post(
    '/reset-password',
    {
      preHandler: limit(20, 15),
      schema: { body: z.object({ token, password: newPassword }), response: ok },
    },
    async (request, reply) => {
      const { password } = request.body;
      await rejectBreached(password);
      await forward(request, reply, '/reset-password', {
        token: request.body.token,
        newPassword: password,
      });
      app.securityLog(request, 'password_reset');
      return OK;
    },
  );

  routes.post(
    '/change-password',
    {
      preHandler: limit(10, 15),
      schema: {
        body: z.object({ currentPassword: anyPassword, password: newPassword }),
        response: ok,
      },
    },
    async (request, reply) => {
      const { currentPassword, password } = request.body;
      const user = await readUser(auth, request);
      if (!user) throw new HttpError(401, 'unauthorized');
      await rejectBreached(password);
      await forward(request, reply, '/change-password', {
        currentPassword,
        newPassword: password,
        // Cierra las demás sesiones y renueva esta.
        revokeOtherSessions: true,
      });
      app.securityLog(request, 'password_changed');
      mail('changed', user.email, '/recuperar', request.headers['accept-language']);
      return OK;
    },
  );

  // Borra la cuenta y, con ella, todo lo que cuelga de su dueño en la base de datos.
  routes.post(
    '/delete-account',
    {
      preHandler: limit(10, 15),
      schema: { body: z.object({ password: anyPassword }), response: ok },
    },
    async (request, reply) => {
      const user = await readUser(auth, request);
      if (!user) throw new HttpError(401, 'unauthorized');
      await forward(request, reply, '/verify-password', request.body);
      await deleteAccount(db, user.id);
      app.securityLog(request, 'account_deleted');
      // La sesión ya no existe: solo queda quitar la cookie.
      await forward(request, reply, '/sign-out', {});
      return OK;
    },
  );

  routes.post('/sign-out-everywhere', { schema: { response: ok } }, async (request, reply) => {
    await forward(request, reply, '/revoke-sessions', {});
    await forward(request, reply, '/sign-out', {});
    return OK;
  });
}

/** Los errores de Better Auth que la web sabe explicar. Los demás son «datos no válidos». */
const ERRORS: Record<string, HttpError['code']> = {
  INVALID_EMAIL_OR_PASSWORD: 'wrong_credentials',
  INVALID_PASSWORD: 'wrong_credentials',
  EMAIL_NOT_VERIFIED: 'email_not_verified',
  USERNAME_IS_ALREADY_TAKEN: 'username_taken',
  // Si dos personas piden el mismo nombre a la vez, lo decide la base de datos.
  FAILED_TO_CREATE_USER: 'username_taken',
  INVALID_TOKEN: 'invalid_token',
  TOKEN_EXPIRED: 'invalid_token',
  UNAUTHORIZED: 'unauthorized',
};
