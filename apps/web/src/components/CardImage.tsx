// Foto de una carta. Si no hay foto, o no carga, deja el hueco con el color de su tipo.

import { useState } from 'react';
import type { CardCategory } from '@pokehub/domain/types';

interface Props {
  src?: string;
  category?: CardCategory;
  className?: string;
}

export function CardImage({ src, category, className = 'card-image' }: Props) {
  const [failed, setFailed] = useState<string | null>(null);
  const classes = `${className} ${category ? `cat-${category}` : ''}`.trim();
  if (!src || failed === src) return <span className={`${classes} empty`} aria-hidden="true" />;
  return (
    <img
      className={classes}
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailed(src)}
    />
  );
}
