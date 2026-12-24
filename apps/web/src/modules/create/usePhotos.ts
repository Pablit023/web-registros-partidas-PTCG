import { useEffect, useState } from 'react';

/** Carga unas fotos y dice cuáles han llegado y cuáles no. Hasta que no estén no se puede imprimir. */
export function usePhotos(urls: string[]): { ready: boolean; failed: Set<string> } {
  const [results, setResults] = useState<ReadonlyMap<string, boolean>>(new Map());
  const pending = urls.filter((url) => !results.has(url));
  const key = JSON.stringify(pending);

  useEffect(() => {
    const images = (JSON.parse(key) as string[]).map((url) => {
      const image = new Image();
      const finish = (ok: boolean) => () => setResults((before) => new Map(before).set(url, ok));
      image.onload = finish(true);
      image.onerror = finish(false);
      image.src = url;
      return image;
    });
    return () => {
      for (const image of images) image.onload = image.onerror = null;
    };
  }, [key]);

  return {
    ready: pending.length === 0,
    failed: new Set(urls.filter((url) => results.get(url) === false)),
  };
}
