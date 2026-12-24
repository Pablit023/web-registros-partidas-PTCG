// Cuentas y sesiones con Better Auth: registro con correo verificado, acceso y recuperación.

import {
  PASSWORD_MAX,
  PASSWORD_MIN,
  USERNAME_MAX,
  USERNAME_MIN,
  USERNAME_PATTERN,
} from '@pokehub/domain/account';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { username } from 'better-auth/plugins/username';
import type { Config } from '../config';
import type { Db } from '../db/client';
import * as schema from '../db/schema';
import { composeMail, mailLanguage, type MailKind, type SendMail } from './mailer';

const HOUR = 60 * 60;
const DAY = 24 * HOUR;

export const AUTH_PATH = '/api/v1/auth';

export function createAuth(options: {
  config: Config;
  db: Db;
  sendMail: SendMail;
  onMailError: (error: unknown) => void;
}) {
  const { config, db, sendMail, onMailError } = options;

  /**
   * Manda el correo sin esperar a que salga: si se esperase, lo que tarda la respuesta diría si el
   * correo está registrado.
   */
  const mail = (kind: MailKind, to: string, path: string, request: Request | undefined) => {
    const language = mailLanguage(request?.headers.get('accept-language'));
    sendMail(composeMail(kind, language, to, `${config.appUrl}${path}`)).catch(onMailError);
    return Promise.resolve();
  };

  return betterAuth({
    appName: 'PokeHub',
    baseURL: config.appUrl,
    basePath: AUTH_PATH,
    secret: config.authSecret,
    trustedOrigins: [config.appUrl],
    database: drizzleAdapter(db, { provider: 'pg', schema }),
    telemetry: { enabled: false },
    // Lo que registra lleva correos dentro: los fallos ya los apunta la API sin datos personales.
    logger: { disabled: true },
    // Los límites de intentos están en routes.ts, con la IP que da Fastify.
    rateLimit: { enabled: false },
    advanced: {
      cookiePrefix: 'pokehub',
      useSecureCookies: config.appUrl.startsWith('https://'),
      defaultCookieAttributes: { httpOnly: true, sameSite: 'lax' },
      database: { generateId: 'uuid' },
      ipAddress: { disableIpTracking: true },
    },
    session: { expiresIn: 30 * DAY, updateAge: DAY },
    // El código de los enlaces se guarda resumido: leer la base de datos no basta para usarlos.
    verification: { storeIdentifier: 'hashed' },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      autoSignIn: false,
      minPasswordLength: PASSWORD_MIN,
      maxPasswordLength: PASSWORD_MAX,
      resetPasswordTokenExpiresIn: HOUR,
      revokeSessionsOnPasswordReset: true,
      // Los códigos van detrás de #, que el navegador no manda a ningún servidor.
      sendResetPassword: ({ user, token }, request) =>
        mail('reset', user.email, `/restablecer#token=${encodeURIComponent(token)}`, request),
      onExistingUserSignUp: ({ user }, request) =>
        mail('existing', user.email, '/recuperar', request),
    },
    emailVerification: {
      expiresIn: HOUR,
      sendOnSignUp: true,
      sendOnSignIn: false,
      autoSignInAfterVerification: false,
      sendVerificationEmail: ({ user, token }, request) =>
        mail('verify', user.email, `/verificar#token=${encodeURIComponent(token)}`, request),
    },
    plugins: [
      username({
        minUsernameLength: USERNAME_MIN,
        maxUsernameLength: USERNAME_MAX,
        usernameValidator: (value) => USERNAME_PATTERN.test(value),
        immutableUsername: true,
      }),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
