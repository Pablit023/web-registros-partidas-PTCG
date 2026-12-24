// Contraseñas filtradas: se pregunta a Have I Been Pwned sin decirle cuál es. Solo se mandan los 5
// primeros caracteres de su resumen SHA-1 y la lista de coincidencias se mira aquí.

import { createHash } from 'node:crypto';

export type IsBreached = (password: string) => Promise<boolean>;

const RANGE_URL = 'https://api.pwnedpasswords.com/range/';

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

/** Si el servicio no contesta, la contraseña se acepta: no puede dejar a nadie sin registrarse. */
export function createBreachCheck(fetchFn: Fetch = fetch): IsBreached {
  return async (password) => {
    const hash = createHash('sha1').update(password).digest('hex').toUpperCase();
    try {
      const response = await fetchFn(RANGE_URL + hash.slice(0, 5), {
        headers: { 'Add-Padding': 'true' },
        signal: AbortSignal.timeout(3000),
      });
      if (!response.ok) return false;
      const lines = (await response.text()).split(/\r?\n/);
      // Las líneas con 0 apariciones son relleno.
      return lines.some((line) => line.startsWith(`${hash.slice(5)}:`) && !line.endsWith(':0'));
    } catch {
      return false;
    }
  };
}
