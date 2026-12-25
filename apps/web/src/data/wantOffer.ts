// Al conseguir una carta que buscabas, se ofrece quitarla de los wants. No se quita sola: puedes querer
// más copias, o en otro idioma.

import type { CollectionKey } from '@pokehub/domain/collection';
import { useSyncExternalStore } from 'react';
import { db } from './db';
import { addToCollection } from './store';

export interface WantOffer {
  cardId: string;
  /** Las copias que acabas de añadir a la colección. */
  copies: number;
}

let offer: WantOffer | null = null;
const listeners = new Set<() => void>();

export function setWantOffer(next: WantOffer | null): void {
  offer = next;
  for (const listener of listeners) listener();
}

export function useWantOffer(): WantOffer | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => offer,
  );
}

/** Suma copias a la colección y, si buscabas esa carta, lo recuerda. */
export async function gotCopies(key: CollectionKey, copies: number): Promise<void> {
  await addToCollection(key, copies);
  if (!(await db.wants.get(key.cardId))) return;
  const before = offer?.cardId === key.cardId ? offer.copies : 0;
  setWantOffer({ cardId: key.cardId, copies: before + copies });
}
