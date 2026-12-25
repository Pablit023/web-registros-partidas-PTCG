import { describe, expect, it } from 'vitest';
import { collectionId, type CollectionItem, countByCard, deckNeeds } from './collection';
import type { DeckCard } from './types';

const card = (
  count: number,
  name: string,
  set: string,
  number: string,
  category: DeckCard['category'],
): DeckCard => ({ count, name, set, number, category });

describe('colección', () => {
  it('suma los montones de una misma carta', () => {
    const item = (variant: CollectionItem['variant'], quantity: number): CollectionItem => {
      const key = { cardId: 'sv06-130', variant, language: 'es', condition: 'NM' } as const;
      return { ...key, id: collectionId(key), quantity, addedAt: '' };
    };
    expect(countByCard([item('holo', 2), item('reverse', 1)])).toEqual(new Map([['sv06-130', 3]]));
    expect(item('holo', 1).id).toBe('sv06-130|holo|es|NM');
  });
});

describe('deckNeeds', () => {
  const deck = [
    card(3, 'Dragapult ex', 'TWM', '130', 'pokemon'),
    card(4, 'Dreepy', 'TWM', '128', 'pokemon'),
    card(3, "Boss's Orders", 'MEG', '114', 'trainer'),
    card(1, "Boss's Orders", 'PAL', '172', 'trainer'),
    card(7, 'Basic {R} Energy', 'SVE', '2', 'energy'),
  ];
  const owned = [
    { cardId: 'sv06-130', names: ['Dragapult ex'], quantity: 1 },
    { cardId: 'sv08.5-073', names: ['Dragapult ex'], quantity: 2 },
    { cardId: 'swsh2-154', names: ['Órdenes de Jefes', "Boss's Orders"], quantity: 2 },
  ];
  const needs = deckNeeds(
    deck,
    owned,
    (c) => (c.set === 'TWM' ? `sv06-${c.number}` : null),
    (c) => c.category === 'energy',
  );

  it('de un Pokémon solo cuenta su edición, y avisa de las otras', () => {
    expect(needs[0]).toMatchObject({ needed: 3, owned: 1, similar: 2 });
    expect(needs[1]).toMatchObject({ needed: 4, owned: 0, similar: 0 });
  });

  it('un Entrenador vale de cualquier edición y se cuenta una vez', () => {
    expect(needs[2]).toMatchObject({ needed: 4, owned: 2, similar: 0 });
  });

  it('las Energías básicas no salen', () => {
    expect(needs).toHaveLength(3);
  });

  it('nunca cuenta más de las que hacen falta', () => {
    const many = [{ cardId: 'sv06-130', names: ['Dragapult ex'], quantity: 9 }];
    const [need] = deckNeeds(
      deck.slice(0, 1),
      many,
      () => 'sv06-130',
      () => false,
    );
    expect(need?.owned).toBe(3);
  });
});
