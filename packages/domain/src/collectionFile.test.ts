import { describe, expect, it } from 'vitest';
import { Catalog, type CatalogCard } from './catalog';
import { collectionId, type CollectionItem, MAX_QUANTITY } from './collection';
import {
  exportCollection,
  fileCodes,
  isCardId,
  isOwnFile,
  matchFile,
  readCollectionFile,
} from './collectionFile';

const card = (id: string, name: string, englishName = name): CatalogCard => {
  const at = id.lastIndexOf('-');
  return { id, localId: id.slice(at + 1), name, englishName, setId: id.slice(0, at) };
};
const catalog = new Catalog(
  [
    card('sv06-128', 'Dreepy'),
    card('sv06-130', 'Dragapult ex'),
    card('sv06.5-007', 'Dreepy'),
    card('sv05-144', 'Pokétableta', 'Poké Pad'),
  ],
  [
    { id: 'sv06.5', name: 'Fábula Sombría', englishName: 'Shrouded Fable', total: 1 },
    { id: 'sv06', name: 'Mascarada Crepuscular', total: 1 },
    { id: 'sv05', name: 'Fuerzas Temporales', total: 1 },
  ],
);
const codes = new Map([['TWM', 'sv06']]);

const item = (changes: Partial<CollectionItem> = {}): CollectionItem => {
  const key = {
    cardId: 'sv06-130',
    variant: 'holo',
    language: 'es',
    condition: 'EX',
    ...changes,
  } as const;
  const addedAt = '2026-12-20T10:00:00.000Z';
  return { ...key, quantity: 2, addedAt, ...changes, id: collectionId(key) };
};

const read = (data: unknown) =>
  matchFile(readCollectionFile(data) ?? [], catalog, codes).map(
    ({ quantity, choices }) => `${quantity} ${choices.map(({ id }) => id).join('/')}`,
  );

describe('el archivo de la colección', () => {
  it('lo que se exporta se vuelve a leer igual', () => {
    const file = exportCollection([item(), item({ cardId: 'sv05-144' })], catalog, 'hoy');
    expect(file.cards[0]).toMatchObject({
      id: 'sv06-130',
      name: 'Dragapult ex',
      setName: 'Mascarada Crepuscular',
      number: '130',
    });
    const cards = readCollectionFile(JSON.parse(JSON.stringify(file))) ?? [];
    expect(cards[0]).toMatchObject({
      quantity: 2,
      variant: 'holo',
      language: 'es',
      condition: 'EX',
      addedAt: '2026-12-20T10:00:00.000Z',
    });
    expect(read(file)).toEqual(['2 sv06-130', '2 sv05-144']);
  });

  it('lee la colección de una copia de seguridad', () => {
    expect(read({ app: 'registro-partidas-ptcg', decks: [], collection: [item()] })).toEqual([
      '2 sv06-130',
    ]);
  });
});

describe('archivos de otras apps', () => {
  it.each([
    ['ids de pokemontcg.io', [{ id: 'sv6-128', count: 3 }], '3 sv06-128'],
    ['ids con pt', [{ id: 'sv6pt5-7' }], '1 sv06.5-007'],
    [
      'código y número',
      [{ Name: 'Dreepy', 'Set Code': 'TWM', Number: '128/167', Qty: '2' }],
      '2 sv06-128',
    ],
    ['nombre de la expansión', [{ name: 'Dreepy', set: 'Mascarada crepuscular' }], '1 sv06-128'],
    [
      'la carta dentro',
      {
        data: [
          {
            quantity: 4,
            card: {
              id: 'x',
              name: 'Dreepy',
              number: '7',
              set: { id: 'sv6pt5', name: 'Shrouded Fable' },
            },
          },
        ],
      },
      '4 sv06.5-007',
    ],
    ['expansión en inglés', [{ name: 'Dreepy', set: 'Shrouded Fable' }], '1 sv06.5-007'],
    ['solo el nombre', { cards: [{ name: 'poke pad' }] }, '1 sv05-144'],
    ['ids con su cantidad', { 'sv06-130': 2 }, '2 sv06-130'],
    ['nombre repetido', [{ name: 'Dreepy' }], '1 sv06.5-007/sv06-128'],
    ['nada que se conozca', [{ name: 'Inventada' }], '1 '],
  ])('%s', (_, data, found) => {
    expect(read(data)).toEqual([found]);
  });

  it('entiende variante, idioma y estado escritos de otra forma', () => {
    const [one, two, three] =
      readCollectionFile([
        { name: 'A', printing: 'Reverse Holofoil', language: 'English', condition: 'Near Mint' },
        { name: 'B', foil: true, lang: 'JP', condition: 'Lightly Played' },
        { name: 'C', finish: 'nonfoil', language: 'klingon' },
      ]) ?? [];
    expect(one).toMatchObject({ variant: 'reverse', language: 'en', condition: 'NM' });
    expect(two).toMatchObject({ variant: 'holo', language: 'ja', condition: 'LP' });
    expect(three).toMatchObject({ variant: 'normal', language: null, condition: null });
  });

  it('se salta las que no se tienen y limita las cantidades', () => {
    const cards = readCollectionFile([
      { name: 'A', quantity: 0 },
      { name: 'B', quantity: -2 },
      { name: 'C', quantity: 1e9 },
      { name: 'D', quantity: 'muchas' },
      'texto',
      null,
    ]);
    expect(cards?.map(({ name, quantity }) => [name, quantity])).toEqual([['C', MAX_QUANTITY]]);
  });

  it.each([null, 'texto', 5, {}, { hola: 'x' }, ['a', 'b'], [{ otra: 'cosa' }]])(
    'dice que no hay cartas en %j',
    (data) => {
      expect(readCollectionFile(data)).toBeNull();
    },
  );

  it('distingue los archivos de aquí', () => {
    expect(isOwnFile(exportCollection([], undefined, ''))).toBe(true);
    expect(isOwnFile({ app: 'registro-partidas-ptcg', collection: [] })).toBe(true);
    expect(isOwnFile({ app: 'otra', cards: [] })).toBe(false);
    expect(isOwnFile([])).toBe(false);
  });

  it('sabe qué ids acepta la API', () => {
    expect(['sv06-130', 'exu-%3F', 'sv06.5-007'].every(isCardId)).toBe(true);
    expect(['', 'con espacios', '<b>', 'x'.repeat(41)].some(isCardId)).toBe(false);
  });

  it('solo pregunta por los códigos que no conoce', () => {
    const cards = readCollectionFile([
      { name: 'A', set: 'twm' },
      { name: 'B', set: 'sv06' },
      { name: 'C', set: 'Fábula sombría' },
    ]);
    expect(fileCodes(cards ?? [], catalog)).toBe('TWM');
  });
});
