// Errores que se le cuentan a quien llama. Cualquier otro se registra dentro y fuera solo se ve un 500
// sin detalles.

import type { FastifyInstance } from 'fastify';
import { isPage } from './web';
import type { SecurityEvent } from './securityLog';
import { hasZodFastifySchemaValidationErrors } from 'fastify-type-provider-zod';

export type ErrorCode =
  | 'invalid_data'
  | 'unauthorized'
  | 'forbidden_origin'
  | 'not_found'
  | 'conflict'
  | 'too_large'
  | 'too_many_requests'
  | 'wrong_credentials'
  | 'email_not_verified'
  | 'username_taken'
  | 'password_breached'
  | 'invalid_token'
  | 'internal';

export class HttpError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: ErrorCode,
  ) {
    super(code);
  }
}

export const notFound = () => new HttpError(404, 'not_found');
export const unauthorized = () => new HttpError(401, 'unauthorized');
export const invalidData = () => new HttpError(400, 'invalid_data');
export const conflict = () => new HttpError(409, 'conflict');

/** Los errores que pueden ser señal de un ataque. */
const SUSPICIOUS = [
  'wrong_credentials',
  'invalid_token',
  'forbidden_origin',
  'too_many_requests',
] as const satisfies (ErrorCode & SecurityEvent)[];
const isSuspicious = (code: string): code is (typeof SUSPICIOUS)[number] =>
  (SUSPICIOUS as readonly string[]).includes(code);

export function registerErrorHandlers(
  app: FastifyInstance,
  { servesWeb, onServerError }: { servesWeb: boolean; onServerError?: () => void },
): void {
  app.setNotFoundHandler((request, reply) => {
    if (servesWeb && isPage(request.method, request.url)) return reply.sendFile('index.html');
    void reply.status(404).send({ error: { code: 'not_found' } });
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof HttpError) {
      if (isSuspicious(error.code)) app.securityLog(request, error.code);
      return reply.status(error.statusCode).send({ error: { code: error.code } });
    }
    if (hasZodFastifySchemaValidationErrors(error)) {
      // Se dice qué campo está mal, no qué valor traía.
      const fields = error.validation.map((issue) => issue.instancePath);
      return reply.status(400).send({ error: { code: 'invalid_data', fields } });
    }
    const status = (error as { statusCode?: number }).statusCode ?? 500;
    if (status === 429) {
      app.securityLog(request, 'too_many_requests');
      return reply.status(429).send({ error: { code: 'too_many_requests' } });
    }
    if (status === 413) return reply.status(413).send({ error: { code: 'too_large' } });
    if (status >= 400 && status < 500) {
      return reply.status(status).send({ error: { code: 'invalid_data' } });
    }
    request.log.error({ err: error }, 'error no controlado');
    onServerError?.();
    return reply.status(500).send({ error: { code: 'internal' } });
  });
}
