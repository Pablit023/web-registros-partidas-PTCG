import { randomUUID } from 'node:crypto';
import { collectionId, type CollectionItem } from '@pokehub/domain/collection';
import type { Archetype, Deck, Game, Tournament } from '@pokehub/domain/types';
import type { Want } from '@pokehub/domain/wants';

export const DATE = '2026-12-01T18:00:00.000Z';

export function deck(overrides: Partial<Deck> = {}): Deck {
  return {
    id: randomUUID(),
    name: 'Dragapult ex',
    cards: [{ count: 4, name: 'Dreepy', set: 'TWM', number: '128', category: 'pokemon' }],
    isCurrent: false,
    createdAt: DATE,
    rawText: '4 Dreepy TWM 128',
    ...overrides,
  };
}

export function archetype(overrides: Partial<Archetype> = {}): Archetype {
  return { id: randomUUID(), name: 'Gardevoir ex', keyCards: [], icons: [], ...overrides };
}

export function tournament(overrides: Partial<Tournament> = {}): Tournament {
  return {
    id: randomUUID(),
    name: 'Liga',
    startedAt: DATE,
    finishedAt: null,
    notes: '',
    placement: null,
    ...overrides,
  };
}

export function game(overrides: Partial<Game> = {}): Game {
  return {
    id: randomUUID(),
    playedAt: DATE,
    status: 'finished',
    deckId: null,
    deckName: 'Dragapult ex',
    prizes: [],
    result: 'win',
    opponentName: 'Misty',
    archetypeId: null,
    detectedArchetypeId: null,
    wentFirst: true,
    turns: 8,
    winReason: 'Premios',
    notes: 'nota privada',
    log: 'log privado',
    opponentCards: ['Pikachu'],
    tournamentId: null,
    round: null,
    ...overrides,
  };
}

export function want(overrides: Partial<Want> = {}): Want {
  return { id: 'sv06-130', quantity: 2, notes: 'En español', addedAt: DATE, ...overrides };
}

export function owned(overrides: Partial<CollectionItem> = {}): CollectionItem {
  const item: CollectionItem = {
    id: '',
    cardId: 'sv06-130',
    variant: 'holo',
    language: 'es',
    condition: 'NM',
    quantity: 2,
    addedAt: DATE,
    ...overrides,
  };
  return { ...item, id: collectionId(item) };
}
