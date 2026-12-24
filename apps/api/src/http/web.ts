// En producción la propia API sirve la web ya compilada: una sola dirección, sin CORS y con las mismas
// cabeceras de seguridad. En desarrollo la sirve Vite.

import fastifyStatic from '@fastify/static';
import type { FastifyInstance } from 'fastify';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ConfigError } from '../config';

const YEAR = 365 * 24 * 60 * 60;

export async function registerWeb(app: FastifyInstance, dir: string): Promise<void> {
  if (!existsSync(join(dir, 'index.html')))
    throw new ConfigError('No está la web compilada: ejecuta pnpm build o revisa WEB_DIR.');
  await app.register(fastifyStatic, {
    root: dir,
    // Cada archivo de la web tiene su ruta: lo que no exista en la carpeta no se busca en el disco.
    wildcard: false,
    cacheControl: false,
    setHeaders: (reply, path) => {
      // Los de assets/ llevan un resumen en el nombre, así que nunca cambian.
      const fixed = path.startsWith(join(dir, 'assets'));
      reply.header('cache-control', fixed ? `public, max-age=${YEAR}, immutable` : 'no-cache');
    },
  });
}

/** Las direcciones de la app (/mazos, /u/ana…) las resuelve la web: a todas les toca su página. */
export function isPage(method: string, url: string): boolean {
  const path = url.split('?')[0] ?? '';
  return method === 'GET' && !path.startsWith('/api/') && !/\.\w+$/.test(path);
}
