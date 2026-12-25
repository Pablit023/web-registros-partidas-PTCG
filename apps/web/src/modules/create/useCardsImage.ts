import { useEffect, useState } from 'react';
import { type CardsImageOptions, renderCardsImage } from './cardsImage';

interface Rendered {
  blob: Blob;
  url: string;
  missing: string[];
}

/** Dibuja la imagen cada vez que cambia algo, sin hacerlo a cada tecla. */
export function useCardsImage(options: CardsImageOptions) {
  const key = JSON.stringify(options);
  const [result, setResult] = useState<{ key: string; image: Rendered | null } | null>(null);

  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      renderCardsImage(JSON.parse(key) as CardsImageOptions).then(
        ({ blob, missing }) => {
          if (current) setResult({ key, image: { blob, missing, url: URL.createObjectURL(blob) } });
        },
        () => current && setResult({ key, image: null }),
      );
    }, 300);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [key]);

  const url = result?.image?.url;
  useEffect(() => (url ? () => URL.revokeObjectURL(url) : undefined), [url]);
  const upToDate = result?.key === key;
  return {
    // Mientras se dibuja la nueva se sigue viendo la anterior.
    image: result?.image ?? null,
    busy: !upToDate,
    failed: upToDate && result.image === null,
  };
}
