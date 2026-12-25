// Los iconos de Pokémon de Limitless, servidos desde la propia app. Los usa la imagen del resumen de un
// torneo: un <canvas> solo se puede exportar si sus imágenes vienen del mismo sitio o permiten CORS, y
// así salen aunque Limitless no lo permita.

import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { notFound } from './errors';
import { limitAttempts } from './limiter';

const ICON_ORIGIN = 'https://r2.limitlesstcg.net/pokemon/gen9/';
/** Un icono pesa unos pocos KB: nada razonable pasa de esto. */
const MAX_BYTES = 512 * 1024;
const MAX_SAVED = 500;

/** Los nombres de icono de Limitless: letras, números y guiones («kangaskhan-mega»). */
export function isIconName(name: string): boolean {
  return name.length <= 64 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(name);
}

export function iconSourceUrl(name: string): string {
  return `${ICON_ORIGIN}${name}.png`;
}

export type FetchIcon = (url: string) => Promise<Response>;

const fetchFromLimitless: FetchIcon = (url) =>
  fetch(url, { redirect: 'error', signal: AbortSignal.timeout(5000) });

/**
 * Devuelve el PNG de un icono, o null si el nombre no vale o Limitless no lo tiene. Guarda en memoria
 * los que ya ha bajado, para no pedirlos otra vez.
 */
export function createIconLoader(fetchIcon: FetchIcon = fetchFromLimitless) {
  const saved = new Map<string, Buffer>();
  return async (name: string): Promise<Buffer | null> => {
    if (!isIconName(name)) return null;
    const known = saved.get(name);
    if (known) return known;
    const response = await fetchIcon(iconSourceUrl(name));
    if (!response.ok) return null;
    if (!(response.headers.get('content-type') ?? '').startsWith('image/png')) return null;
    const body = Buffer.from(await response.arrayBuffer());
    if (body.length > MAX_BYTES) return null;
    if (saved.size >= MAX_SAVED) saved.clear();
    saved.set(name, body);
    return body;
  };
}

export async function iconRoutes(
  app: FastifyInstance,
  {
    limitFactor,
    load = createIconLoader(),
  }: { limitFactor: number; load?: ReturnType<typeof createIconLoader> },
): Promise<void> {
  app.withTypeProvider<ZodTypeProvider>().get(
    '/icons/:name',
    {
      onRequest: limitAttempts(200 * limitFactor, 1),
      schema: { params: z.object({ name: z.string().refine(isIconName) }) },
    },
    async (request, reply) => {
      // Si Limitless no contesta, para la web es lo mismo que si no hubiera icono.
      const icon = await load(request.params.name).catch(() => null);
      if (!icon) throw notFound();
      return reply.type('image/png').header('cache-control', 'public, max-age=86400').send(icon);
    },
  );
}
