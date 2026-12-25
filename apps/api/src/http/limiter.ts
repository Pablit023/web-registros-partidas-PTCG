// Límite de intentos para acciones delicadas (entrar, registrarse, mandar solicitudes…). El de
// @fastify/rate-limit solo se aplica una vez por petición, y aquí hacen falta varios a la vez. Las
// cuentas se llevan en memoria: vale mientras la API sea un solo proceso.

import type { FastifyRequest } from 'fastify';
import { clientKey } from './clientIp';
import { HttpError } from './errors';

const MAX_KEYS = 50_000;

export class Limiter {
  private readonly attempts = new Map<string, { count: number; until: number }>();

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  /** Cuenta un intento. Devuelve false si ya se han gastado todos los de esta ventana. */
  hit(key: string): boolean {
    const now = this.now();
    const current = this.attempts.get(key);
    if (current && current.until > now) {
      current.count += 1;
      return current.count <= this.max;
    }
    if (this.attempts.size >= MAX_KEYS) this.clean(now);
    this.attempts.delete(key);
    this.attempts.set(key, { count: 1, until: now + this.windowMs });
    return this.max >= 1;
  }

  /** Quita los caducados y, si aún son demasiados, los más antiguos, para no llenar la memoria. */
  private clean(now: number) {
    for (const [key, { until }] of this.attempts) if (until <= now) this.attempts.delete(key);
    for (const key of this.attempts.keys()) {
      if (this.attempts.size < MAX_KEYS) break;
      this.attempts.delete(key);
    }
  }
}

/** Un límite de `max` intentos cada `minutes` minutos por lo que devuelva `key` (por defecto, la IP). */
export function limitAttempts(
  max: number,
  minutes: number,
  key: (request: FastifyRequest) => string = clientKey,
) {
  const limiter = new Limiter(max, minutes * 60_000);
  return async (request: FastifyRequest): Promise<void> => {
    if (!limiter.hit(key(request))) throw new HttpError(429, 'too_many_requests');
  };
}
