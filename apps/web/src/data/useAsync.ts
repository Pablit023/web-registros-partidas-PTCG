import { useCallback, useEffect, useState } from 'react';

export interface Async<T> {
  data: T | undefined;
  /** Si no se ha podido cargar. */
  failed: boolean;
  error: unknown;
  retry: () => void;
}

/**
 * Carga algo cada vez que cambia la función o sus argumentos. `load` tiene que ser siempre la misma
 * función (de un módulo), no una creada al pintar.
 */
export function useAsync<A extends string[], T>(
  load: (...args: A) => Promise<T>,
  ...args: A
): Async<T> {
  const key = JSON.stringify(args);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: T; error?: unknown } | null>(null);

  useEffect(() => {
    let current = true;
    load(...(JSON.parse(key) as A)).then(
      (data) => current && setResult({ key, data }),
      (error: unknown) => current && setResult({ key, error }),
    );
    return () => {
      current = false;
    };
  }, [load, key, attempt]);

  const retry = useCallback(() => {
    setResult(null);
    setAttempt((n) => n + 1);
  }, []);
  // Lo de antes no sirve si han cambiado los argumentos.
  const shown = result?.key === key ? result : null;
  const failed = shown !== null && 'error' in shown;
  return { data: shown?.data, failed, error: shown?.error, retry };
}
