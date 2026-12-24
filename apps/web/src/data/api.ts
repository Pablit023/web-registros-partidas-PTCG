// Llamadas a la API. La sesión va en una cookie que la página no puede leer; aquí solo se mandan
// datos y se traducen los errores a un código que cada pantalla sabe explicar.

import { getLanguage } from '../i18n';

export type ApiErrorCode =
  | 'offline'
  | 'invalid_data'
  | 'unauthorized'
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

export class ApiError extends Error {
  constructor(readonly code: ApiErrorCode) {
    super(code);
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

const unauthorizedListeners = new Set<() => void>();

/** Avisa cuando la API dice que ya no hay sesión (caducada, o cerrada desde otro sitio). */
export function onUnauthorized(listener: () => void): () => void {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
}

export async function api<T = unknown>(method: Method, path: string, body?: object): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      headers: {
        // El idioma elegido en la app, para los correos.
        'Accept-Language': getLanguage(),
        ...(body && { 'Content-Type': 'application/json' }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError('offline');
  }
  // Con la API apagada, quien responde es el servidor de la web, y no con JSON.
  const data = (await response.json().catch(() => null)) as
    (T & { error?: { code: ApiErrorCode } }) | null;
  if (data === null) throw new ApiError(response.status >= 500 ? 'offline' : 'internal');
  if (!response.ok) {
    const code = data.error?.code ?? 'internal';
    if (code === 'unauthorized') for (const listener of unauthorizedListeners) listener();
    throw new ApiError(code);
  }
  return data;
}

export function errorCode(error: unknown): ApiErrorCode {
  return error instanceof ApiError ? error.code : 'internal';
}
