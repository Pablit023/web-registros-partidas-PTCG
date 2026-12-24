// Errores que se le cuentan a quien llama. Cualquier otro se registra dentro y fuera solo se ve un 500
// sin detalles.

import type { FastifyInstance } from 'fastify';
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

export function registerErrorHandlers(app: FastifyInstance): void {
  app.setNotFoundHandler((_request, reply) => {
    void reply.status(404).send({ error: { code: 'not_found' } });
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof HttpError) {
      return reply.status(error.statusCode).send({ error: { code: error.code } });
    }
    if (hasZodFastifySchemaValidationErrors(error)) {
      // Se dice qué campo está mal, no qué valor traía.
      const fields = error.validation.map((issue) => issue.instancePath);
      return reply.status(400).send({ error: { code: 'invalid_data', fields } });
    }
    const status = (error as { statusCode?: number }).statusCode ?? 500;
    if (status === 429) return reply.status(429).send({ error: { code: 'too_many_requests' } });
    if (status === 413) return reply.status(413).send({ error: { code: 'too_large' } });
    if (status >= 400 && status < 500) {
      return reply.status(status).send({ error: { code: 'invalid_data' } });
    }
    request.log.error({ err: error }, 'error no controlado');
    return reply.status(500).send({ error: { code: 'internal' } });
  });
}
