// Medidas que valen para todas las rutas: cabeceras, origen de los cambios y límite de peticiones.

import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import type { FastifyInstance } from 'fastify';
import type { Config } from '../config';
import { clientKey } from './clientIp';
import { HttpError } from './errors';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** De dónde baja la web las fotos y los datos de las cartas, y los iconos de los mazos. */
const CARD_HOSTS = ['https://api.tcgdex.net', 'https://assets.tcgdex.net'];
const ICON_HOST = 'https://r2.limitlesstcg.net';

export async function registerSecurity(
  app: FastifyInstance,
  config: Config,
  requestsPerMinute = 600,
): Promise<void> {
  await app.register(helmet, {
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        fontSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'blob:', ...CARD_HOSTS, ICON_HOST],
        connectSrc: ["'self'", ...CARD_HOSTS, ICON_HOST],
        objectSrc: ["'none'"],
        baseUri: ["'none'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    // Las fotos de TCGdex no mandan la cabecera que pide COEP.
    crossOriginEmbedderPolicy: false,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    strictTransportSecurity:
      config.env === 'production' ? { maxAge: 31_536_000, includeSubDomains: true } : false,
  });

  await app.register(rateLimit, {
    max: requestsPerMinute,
    timeWindow: '1 minute',
    keyGenerator: clientKey,
  });

  // Las sesiones van en una cookie, así que un cambio solo vale si lo pide la propia web (CSRF). No se
  // activa CORS: otras páginas no pueden leer las respuestas.
  app.addHook('onRequest', async (request) => {
    if (SAFE_METHODS.has(request.method)) return;
    if (request.headers.origin !== config.appUrl) throw new HttpError(403, 'forbidden_origin');
  });

  // Lo que devuelve la API es de cada persona: que no se quede en ninguna caché.
  app.addHook('onSend', async (request, reply) => {
    if (request.url.startsWith('/api/') && !reply.hasHeader('cache-control'))
      reply.header('cache-control', 'no-store');
  });
}
