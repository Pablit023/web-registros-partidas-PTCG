// Traduce al español los nombres de las cartas de un mazo con la API pública de TCGdex
// (https://tcgdex.dev): busca la expansión por su código oficial, como TWM, y la carta por su número.
// Solo se usa al importar o al pulsar "Traducir"; sin conexión, el mazo se guarda sin traducir.

import { basicEnergyLogName, normalizeCardNumber } from '@pokehub/domain/cardNames';
import type { DeckCard } from '@pokehub/domain/types';
import { getMessages } from '../i18n';
import { browserFetch, type Fetch, setCards, setIdByCode } from './tcgdex';

export interface TranslationResult {
  cards: DeckCard[];
  /** Cartas que no tenían traducción y ahora la tienen. */
  translated: number;
  /** Cartas que siguen sin traducción. */
  missing: string[];
  /** Si falló la conexión con TCGdex. */
  error?: string;
}

/** Los nombres en español de una expansión, por número de carta. */
async function loadNames(code: string, fetchFn: Fetch): Promise<Map<string, string>> {
  const id = await setIdByCode(code, fetchFn);
  const cards = id ? await setCards(id, 'es', fetchFn) : [];
  return new Map(cards.map((card) => [normalizeCardNumber(card.localId), card.name]));
}

/** Rellena `logName` en las cartas que no lo tienen. Nunca cambia una traducción que ya existe. */
export async function translateDeckCards(
  cards: DeckCard[],
  fetchFn: Fetch = browserFetch,
): Promise<TranslationResult> {
  const result: DeckCard[] = [];
  let translated = 0;
  let error: string | undefined;

  for (const card of cards) {
    if (card.logName) {
      result.push(card);
      continue;
    }
    const energy = card.category === 'energy' ? basicEnergyLogName(card.name) : null;
    let logName = energy;
    if (!logName && card.set && card.number && !error) {
      try {
        const names = await loadNames(card.set, fetchFn);
        logName = names.get(normalizeCardNumber(card.number)) ?? null;
      } catch {
        error = getMessages().decks.tcgdexUnreachable;
      }
    }
    if (logName) {
      translated += 1;
      result.push({ ...card, logName });
    } else {
      result.push(card);
    }
  }

  const missing = result.filter((c) => !c.logName).map((c) => c.name);
  return { cards: result, translated, missing, error };
}
