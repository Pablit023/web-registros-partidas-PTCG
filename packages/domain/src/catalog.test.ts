import { describe, expect, it } from 'vitest';
import {
  groupSets,
  cardmarketUrl,
  Catalog,
  isPocketCard,
  isPocketRarity,
  mergeCatalog,
  priceValue,
  readMarket,
} from './catalog';

const catalog = new Catalog(
  mergeCatalog(
    [
      { id: 'base1-4', localId: '4', name: 'Charizard', image: 'en/base1/4' },
      { id: 'me01-114', localId: '114', name: "Boss's Orders", image: 'en/me01/114' },
      { id: 'sv06-130', localId: '130', name: 'Dragapult ex', image: 'en/sv06/130' },
      { id: 'sv06-128', localId: '128', name: 'Dreepy', image: 'en/sv06/128' },
      { id: 'sve-5', localId: '5', name: 'Psychic Energy' },
      { id: 'A1-001', localId: '001', name: 'Bulbasaur' },
      { id: 'P-A-003', localId: '003', name: 'Charizard' },
    ],
    [
      { id: 'me01-114', localId: '114', name: 'Órdenes de Jefes' },
      { id: 'sv06-130', localId: '130', name: 'Dragapult ex', image: 'es/sv06/130' },
      { id: 'sve-5', localId: '5', name: 'Energía Psíquica' },
    ],
  ),
  [
    { id: 'me01', name: 'Megaevolución', total: 188 },
    { id: 'sv06', name: 'Mascarada Crepuscular', total: 226 },
    { id: 'base1', name: 'Edición Básica', total: 102 },
  ],
);
const found = (text: string, setId?: string) =>
  catalog.search({ text, setId }).map((card) => card.id);

describe('groupSets', () => {
  const set = (id: string) => ({ id });
  const series = [
    { id: 'mc', name: "McDonald's", setIds: ['2024sv'] },
    { id: 'base', name: 'Clásica', setIds: ['base1', 'base2'] },
    { id: 'sv', name: 'Escarlata y Púrpura', setIds: ['sv01', 'sv06'] },
  ];

  it('ordena los bloques del más nuevo al más antiguo, con los sueltos al final', () => {
    const sets = ['nuevo', '2024sv', 'sv06', 'sv01', 'base2', 'base1'].map(set);
    expect(groupSets(sets, series)).toEqual([
      { id: 'sv', name: 'Escarlata y Púrpura', sets: [set('sv06'), set('sv01')] },
      { id: 'base', name: 'Clásica', sets: [set('base2'), set('base1')] },
      { id: 'mc', name: "McDonald's", sets: [set('2024sv')] },
      { id: '', name: null, sets: [set('nuevo')] },
    ]);
  });

  it('sin bloques sale todo junto', () => {
    expect(groupSets([set('sv06')], [])).toEqual([{ id: '', name: null, sets: [set('sv06')] }]);
  });
});

describe('Catalog', () => {
  it('junta los dos idiomas y deja fuera las cartas de Pocket', () => {
    expect(catalog.cards.map((c) => c.id)).toEqual([
      'me01-114',
      'sv06-128',
      'sv06-130',
      'base1-4',
      'sve-5',
    ]);
    expect(catalog.get('me01-114')).toMatchObject({
      name: 'Órdenes de Jefes',
      englishName: "Boss's Orders",
      image: 'en/me01/114',
      setId: 'me01',
    });
    expect(catalog.get('sv06-130')?.image).toBe('es/sv06/130');
  });

  it('busca en los dos idiomas, sin tildes ni signos', () => {
    expect(found('ordenes')).toEqual(['me01-114']);
    expect(found('bosss orders')).toEqual(['me01-114']);
    expect(found('Boss’s')).toEqual(['me01-114']);
    expect(found('energia psiquica')).toEqual(['sve-5']);
  });

  it('acepta el número y la expansión', () => {
    expect(found('130')).toEqual(['sv06-130']);
    expect(found('charizard 004')).toEqual(['base1-4']);
    expect(found('dra crepuscular')).toEqual(['sv06-130']);
    expect(found('', 'sv06')).toEqual(['sv06-128', 'sv06-130']);
  });

  it('se puede limitar a unas cartas', () => {
    const only = [new Set(['sv06-130', 'base1-4']), new Set(['sv06-130'])];
    expect(catalog.search({ text: '', only }).map((c) => c.id)).toEqual(['sv06-130']);
  });
});

describe('Pocket', () => {
  it('reconoce sus cartas y sus rarezas, y no las de papel', () => {
    for (const id of ['A1-001', 'A1a-01', 'P-A-1', 'B2a-9']) expect(isPocketCard(id)).toBe(true);
    for (const id of ['base1-4', 'swsh12.5-153', '2024sv-6', 'sv08.5-073', 'xyp-XY01'])
      expect(isPocketCard(id)).toBe(false);
    for (const r of ['Dos Diamantes', 'One Star', 'Crown', 'Trois Étoiles', 'Un Chromatique'])
      expect(isPocketRarity(r)).toBe(true);
    for (const r of ['Shiny rare', 'Holo Rara VSTAR', 'Rara Doble', 'Shiny Ultra Rare'])
      expect(isPocketRarity(r)).toBe(false);
  });
});

describe('precio', () => {
  const cardmarket = {
    updated: '2026-12-24T14:33:53.416Z',
    idProduct: 769304,
    avg: 1.34,
    low: 0.25,
    trend: 1.41,
    avg30: 1.32,
    'low-holo': null,
    'trend-holo': 0,
  };

  it('lee los precios y trata el 0 como que no hay', () => {
    const variants = { normal: true, reverse: true };
    expect(readMarket({ pricing: { cardmarket }, variants })).toEqual({
      updated: cardmarket.updated,
      productId: 769304,
      normal: { low: 0.25, trend: 1.41, average: 1.32 },
      reverse: null,
    });
    expect(
      readMarket({ pricing: { cardmarket: { ...cardmarket, 'trend-holo': 3 } }, variants }),
    ).toMatchObject({ reverse: { trend: 3 } });
    // En una carta que solo es holo, esos precios no son de una versión reverse.
    expect(
      readMarket({
        pricing: { cardmarket: { ...cardmarket, 'trend-holo': 3 } },
        variants: { holo: true },
      })?.reverse,
    ).toBeNull();
  });

  it('sin datos no hay precio', () => {
    expect(readMarket({})).toBeNull();
    expect(readMarket({ pricing: { cardmarket: null } })).toBeNull();
    expect(readMarket({ pricing: { cardmarket: { idProduct: 3, trend: 0 } } })).toBeNull();
    expect(priceValue({ low: 1, trend: null, average: 2 })).toBe(2);
    expect(priceValue(null)).toBeNull();
  });

  it('enlaza a la carta exacta o a la búsqueda', () => {
    const card = { englishName: "Boss's Orders & more" };
    expect(cardmarketUrl({ ...card, productId: 769304 }, 'es')).toBe(
      'https://www.cardmarket.com/es/Pokemon/Products?idProduct=769304',
    );
    expect(cardmarketUrl(card, 'pt')).toBe(
      "https://www.cardmarket.com/en/Pokemon/Products/Search?searchString=Boss's%20Orders%20%26%20more",
    );
  });
});
