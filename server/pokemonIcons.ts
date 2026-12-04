// Copia local de los iconos de Pokémon de Limitless, servida por el propio servidor de Vite
// (`pnpm dev` y `pnpm preview`) en /api/icono/<nombre>. La usa la imagen del resumen de un torneo:
// un <canvas> solo se puede exportar si sus imágenes vienen del mismo sitio o permiten CORS, y así
// los iconos salen aunque Limitless no lo permita.
//
//   GET /api/icono/dragapult → el PNG del icono, o 404 si no existe

import type { ServerResponse } from 'node:http';
import type { Connect, Plugin } from 'vite';

export const ICON_PATH = '/api/icono';
const ICON_ORIGIN = 'https://r2.limitlesstcg.net/pokemon/gen9/';
/** Un icono pesa unos pocos KB: nada razonable pasa de esto. */
const MAX_BYTES = 512 * 1024;

/** Los nombres de icono de Limitless: letras, números y guiones («kangaskhan-mega»). */
export function isIconName(name: string): boolean {
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) && name.length <= 64;
}

export function iconSourceUrl(name: string): string {
  return `${ICON_ORIGIN}${name}.png`;
}

type Fetch = (url: string) => Promise<Response>;

/**
 * Devuelve el PNG de un icono, o null si el nombre no vale o Limitless no lo tiene. Guarda en memoria
 * los que ya ha bajado, para no pedirlos otra vez.
 */
export function createIconLoader(fetchIcon: Fetch = (url) => fetch(url)) {
  const cache = new Map<string, Buffer>();
  return async (name: string): Promise<Buffer | null> => {
    if (!isIconName(name)) return null;
    const cached = cache.get(name);
    if (cached) return cached;
    const response = await fetchIcon(iconSourceUrl(name));
    if (!response.ok) return null;
    if (!(response.headers.get('content-type') ?? '').startsWith('image/png')) return null;
    const body = Buffer.from(await response.arrayBuffer());
    if (body.length > MAX_BYTES) return null;
    cache.set(name, body);
    return body;
  };
}

function sendError(res: ServerResponse, status: number) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.end(status === 404 ? 'No existe ese icono.' : 'No se pudo bajar el icono.');
}

/** Plugin de Vite que añade /api/icono a `pnpm dev` y a `pnpm preview`. */
export function pokemonIconsPlugin(load = createIconLoader()): Plugin {
  const mount = (middlewares: Connect.Server) => {
    middlewares.use(ICON_PATH, (req, res) => {
      if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET');
        sendError(res, 405);
        return;
      }
      // Dentro del middleware, req.url es lo que va detrás de /api/icono: «/dragapult».
      const name = decodeURIComponent((req.url ?? '').split('?')[0]?.replace(/^\//, '') ?? '');
      load(name)
        .then((icon) => {
          if (!icon) return sendError(res, 404);
          res.statusCode = 200;
          res.setHeader('Content-Type', 'image/png');
          res.setHeader('Cache-Control', 'public, max-age=86400');
          res.end(icon);
        })
        .catch(() => sendError(res, 502));
    });
  };
  return {
    name: 'ptcg-pokemon-icons',
    configureServer: (server) => mount(server.middlewares),
    configurePreviewServer: (server) => mount(server.middlewares),
  };
}
