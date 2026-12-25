// Las fotos de una repetición. El log solo dice nombres, en español, así que se enseña una carta que se
// llame así: la de tu mazo si se sabe y, si no, la de la expansión más nueva.

import { basicEnergyLogName, logNameOf } from '@pokehub/domain/cardNames';
import { type Catalog, cardImageUrl } from '@pokehub/domain/catalog';
import type { DeckCard } from '@pokehub/domain/types';
import { useCallback, useMemo } from 'react';
import { basicEnergyCardId } from '../../data/cardImages';
import { loadCatalog } from '../../data/catalog';
import { useDeckMatcher } from '../../data/deckCatalog';
import { useAsync } from '../../data/useAsync';

/** Para comparar: sin mayúsculas, tildes, signos ni lo que va entre paréntesis. */
const plain = (name: string) =>
  name
    .replace(/\([^)]*\)/g, '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

function byName(catalog: Catalog): Map<string, string> {
  const images = new Map<string, string>();
  for (const card of catalog.cards) {
    if (!card.image) continue;
    // El catálogo va de lo más nuevo a lo más antiguo: vale la primera.
    for (const name of [card.name, card.englishName]) {
      const key = plain(name);
      if (!images.has(key)) images.set(key, card.image);
    }
  }
  return images;
}

export type PhotoSize = 'low.webp' | 'high.webp';
export type ImageOfName = (name: string, size?: PhotoSize) => string | undefined;

const NO_CARDS: DeckCard[] = [];

export function useNameImages(deck: DeckCard[] = NO_CARDS): ImageOfName {
  // Siempre el catálogo en español, que es como escribe el log, sea cual sea el idioma de la app.
  const { data: catalog } = useAsync(loadCatalog, 'es');
  const matcher = useDeckMatcher(deck);
  const known = useMemo(() => (catalog ? byName(catalog) : null), [catalog]);
  const own = useMemo(() => {
    const images = new Map<string, string>();
    if (!matcher) return images;
    for (const card of deck) {
      const image = matcher.catalog.get(matcher.cardIdOf(card) ?? '')?.image;
      if (image) images.set(plain(logNameOf(card)), image);
    }
    return images;
  }, [deck, matcher]);

  return useCallback(
    (name, size = 'low.webp') => {
      const energy = basicEnergyLogName(name)
        ? basicEnergyCardId({ name, set: '', number: '' })
        : null;
      const image = energy
        ? catalog?.get(energy)?.image
        : (own.get(plain(name)) ?? known?.get(plain(name)));
      return image && cardImageUrl(image, size);
    },
    [catalog, known, own],
  );
}
