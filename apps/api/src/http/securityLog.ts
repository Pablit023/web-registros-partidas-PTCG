// Lo que hay que poder mirar después de un ataque: contraseñas equivocadas, límites pasados, cambios de
// contraseña… Sin nombres, correos ni direcciones: la dirección sale como un código que solo sirve para
// ver si dos avisos vienen del mismo sitio.

import type { FastifyInstance, FastifyRequest } from 'fastify';
import { createHmac } from 'node:crypto';
import { clientKey } from './clientIp';

export type SecurityEvent =
  | 'wrong_credentials'
  | 'invalid_token'
  | 'forbidden_origin'
  | 'too_many_requests'
  | 'password_changed'
  | 'password_reset'
  | 'account_deleted';

declare module 'fastify' {
  interface FastifyInstance {
    securityLog: (request: FastifyRequest, event: SecurityEvent) => void;
  }
}

export function registerSecurityLog(
  app: FastifyInstance,
  secret: string,
  onEvent?: (event: SecurityEvent) => void,
): void {
  app.decorate('securityLog', (request: FastifyRequest, event: SecurityEvent) => {
    const from = createHmac('sha256', secret).update(clientKey(request)).digest('hex').slice(0, 12);
    request.log.warn({ security: event, from, route: request.routeOptions.url }, 'seguridad');
    onEvent?.(event);
  });
}
