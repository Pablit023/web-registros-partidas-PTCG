import swagger from '@fastify/swagger';
import Fastify, {
  type FastifyError,
  type FastifyInstance,
  type FastifyServerOptions,
} from 'fastify';
import {
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';
import { z } from 'zod';
import { accountRoutes } from './auth/account';
import { createAuth } from './auth/auth';
import { createAccountMail, createMailer, type SendMail } from './auth/mailer';
import { createBreachCheck, type IsBreached } from './auth/passwords';
import { authRoutes } from './auth/routes';
import { requireUser } from './auth/session';
import type { Config } from './config';
import { dataRoutes } from './data/routes';
import { profileRoutes } from './social/profileRoutes';
import { peopleRoutes } from './social/routes';
import { type Db, ping } from './db/client';
import { createAlerts } from './http/alerts';
import { registerErrorHandlers } from './http/errors';
import { iconRoutes } from './http/icons';
import { registerSecurity } from './http/security';
import { registerSecurityLog } from './http/securityLog';
import { registerWeb } from './http/web';

const CHECK_ALERTS_EVERY = 5 * 60 * 1000;

export interface AppOptions {
  config: Config;
  db: Db;
  requestsPerMinute?: number;
  /** Multiplica los límites de intentos de las cuentas. */
  limitFactor?: number;
  sendMail?: SendMail;
  isBreached?: IsBreached;
  /** Dónde escribir el registro. Solo lo cambian los tests. */
  logStream?: { write: (line: string) => void };
}

/** Monta la API sin ponerla a escuchar, para poder probarla entera en los tests. */
export async function buildApp({
  config,
  db,
  requestsPerMinute,
  limitFactor = 1,
  sendMail = createMailer(config),
  isBreached = createBreachCheck(),
  logStream,
}: AppOptions): Promise<FastifyInstance> {
  const app = Fastify({
    trustProxy: (_address, hop) => hop < config.trustedProxies,
    bodyLimit: 1024 * 1024,
    logger: loggerOptions(config, logStream),
  });
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  const alerts = config.alertEmail ? createAlerts(config.alertEmail, sendMail) : null;
  registerSecurityLog(app, config.authSecret, alerts?.count);
  registerErrorHandlers(app, {
    servesWeb: config.webDir !== null,
    onServerError: () => alerts?.count('server_error'),
  });
  if (alerts) {
    const check = () =>
      alerts.check().catch(() => app.log.error('no se pudo mandar el aviso de que algo va mal'));
    const timer = setInterval(() => void check(), CHECK_ALERTS_EVERY);
    app.addHook('onClose', () => clearInterval(timer));
  }
  await registerSecurity(app, config, requestsPerMinute);
  if (config.webDir) await registerWeb(app, config.webDir);
  await app.register(swagger, {
    openapi: { info: { title: 'API de PokeHub', version: '1' } },
    transform: jsonSchemaTransform,
  });

  const mail = createAccountMail(config, sendMail, () =>
    app.log.error('no se pudo mandar un correo'),
  );
  const auth = createAuth({ config, db, mail });

  await app.register(
    async (api) => {
      await api.register(authRoutes, {
        prefix: '/auth',
        auth,
        db,
        config,
        mail,
        isBreached,
        limitFactor,
      });
      // Todo lo que cuelga de aquí exige haber entrado.
      await api.register(
        async (me) => {
          requireUser(me, auth);
          await me.register(dataRoutes, { db, limitFactor });
          await me.register(peopleRoutes, { db, limitFactor });
          await me.register(accountRoutes, { db });
        },
        { prefix: '/me' },
      );
      await api.register(profileRoutes, { db, auth, limitFactor });
      await api.register(iconRoutes, { limitFactor });
      const routes = api.withTypeProvider<ZodTypeProvider>();
      routes.get(
        '/health',
        { schema: { response: { 200: z.object({ ok: z.literal(true) }) } } },
        async () => {
          await ping(db);
          return { ok: true as const };
        },
      );
      // La descripción de la API solo hace falta para desarrollar.
      if (config.env !== 'production')
        api.get('/openapi.json', { schema: { hide: true } }, () => app.swagger());
    },
    { prefix: '/api/v1' },
  );
  return app;
}

/** El registro interno, sin contraseñas, tokens ni datos personales. */
function loggerOptions(
  config: Config,
  stream: AppOptions['logStream'],
): FastifyServerOptions['logger'] {
  if (config.env === 'test' && !stream) return false;
  return {
    ...(stream && { stream }),
    level: config.env === 'production' ? 'info' : 'warn',
    serializers: {
      // Ni las cabeceras ni la dirección completa, que puede llevar un token o una búsqueda.
      req: (request) => ({ method: request.method, path: request.url.split('?')[0] ?? '' }),
      // El mensaje de una consulta fallida lleva sus datos: solo se guarda qué falló y dónde.
      err: (error: FastifyError) => ({
        type: error.name,
        message: error.code ?? error.name,
        stack: (error.stack ?? '')
          .split('\n')
          .filter((line) => /^\s+at /.test(line))
          .join('\n'),
      }),
    },
  };
}
