import { cardImageUrl, type CatalogCard } from '@pokehub/domain/catalog';
import type { ReactNode } from 'react';
import { CardImage } from './CardImage';

/** El contenido de una carta en una cuadrícula: foto, nombre, expansión y número. */
export function CatalogTile({
  card,
  setName,
  children,
}: {
  card: CatalogCard;
  setName: string;
  children?: ReactNode;
}) {
  return (
    <>
      <CardImage src={card.image && cardImageUrl(card.image, 'low.webp')} />
      <span className="card-name">{card.name}</span>
      <span className="card-set muted">
        {setName} · {card.localId}
      </span>
      {children}
    </>
  );
}
