import { describe, expect, it } from 'vitest';
import {
  codesOf,
  matchCardList,
  parseCardList,
  parseNumbers,
  type SetVariants,
  variantFor,
} from './cardList';
import { Catalog, type CatalogCard } from './catalog';

const card = (id: string, name: string, englishName = name): CatalogCard => {
  const [setId = '', localId = ''] = id.split('-');
  return { id, localId, name, englishName, setId };
};

const catalog = new Catalog(
  [
    card('sv06-128', 'Dreepy'),
    card('sv08.5-071', 'Dreepy'),
    card('sv01-196', 'Ultra Ball'),
    card('swsh1-186', 'Ultra Ball'),
    card('sv05-144', 'Pokétableta', 'Poké Pad'),
    card('sv03.5-005', 'Charmeleon'),
    card('xy12-12', 'Charizard EX'),
    card('sv10-137', 'Porygon2'),
  ],
  ['sv10', 'sv08.5', 'sv06', 'sv05', 'sv03.5', 'sv01', 'swsh1', 'xy12'].map((id) => ({
    id,
    name: id,
    total: 1,
  })),
);
const setIds = new Map([
  ['TWM', 'sv06'],
  ['TEF', 'sv05'],
  ['MEW', 'sv03.5'],
]);

const read = (text: string) =>
  matchCardList(parseCardList(text), catalog, setIds).map(
    ({ quantity, choices }) => `${quantity} ${choices.map(({ id }) => id).join('/')}`,
  );

describe('listas de cartas', () => {
  it.each([
    ['4 Dreepy TWM 128', '4 sv06-128'],
    ['4x Dreepy (TWM 128)', '4 sv06-128'],
    ['Dreepy TWM 128 x2', '2 sv06-128'],
    ['TWM 128', '1 sv06-128'],
    ['TWM-128/167', '1 sv06-128'],
    ['twm 128 x3', '3 sv06-128'],
    ['3;Dreepy;TWM;128', '3 sv06-128'],
    ['2 Poké Pad TEF 144', '2 sv05-144'],
    ['MEW 5', '1 sv03.5-005'],
  ])('encuentra la edición exacta: %s', (line, found) => {
    expect(read(line)).toEqual([found]);
  });

  it.each([
    ['2 ultra ball', '2 sv01-196/swsh1-186'],
    ['Dreepy 71', '1 sv08.5-071'],
    ['Dreepy 999', '1 sv08.5-071/sv06-128'],
    ['pokepad', '1 '],
    ['poke pad', '1 sv05-144'],
    ['Charizard EX 12', '1 xy12-12'],
    ['Porygon2', '1 sv10-137'],
    ['Dreepy XXX 128', '1 sv06-128'],
  ])('sin la edición, busca por el nombre y el número: %s', (line, found) => {
    expect(read(line)).toEqual([found]);
  });

  it('se salta los títulos de TCG Live y las líneas vacías', () => {
    const text = 'Pokémon: 4\n4 Dreepy TWM 128\n\nTrainer: 1\n1 Ultra Ball\n\nTotal Cards: 5';
    expect(read(text)).toEqual(['4 sv06-128', '1 sv01-196/swsh1-186']);
  });

  it('pide solo los códigos que hacen falta', () => {
    expect(codesOf(parseCardList('Dreepy TWM 128\nTWM 1\ntef 144\nUltra Ball'))).toBe('TEF,TWM');
  });
});

describe('parseNumbers', () => {
  it('admite tramos y repetidos', () => {
    expect(parseNumbers('1-3, 45 45;TG12')).toEqual(['1', '2', '3', '45', '45', 'TG12']);
    expect(parseNumbers('9-3')).toEqual(['9-3']);
  });
});

describe('variantFor', () => {
  const known: SetVariants = {
    normal: new Set(['a']),
    holo: new Set(['b']),
    reverse: new Set(['a']),
  };
  it('usa la que se pide si la carta la tiene y, si no, la más común', () => {
    expect(variantFor('a', null, known)).toBe('normal');
    expect(variantFor('b', null, known)).toBe('holo');
    expect(variantFor('a', 'reverse', known)).toBe('reverse');
    expect(variantFor('b', 'reverse', known)).toBe('holo');
    expect(variantFor('c', 'reverse', known)).toBe('reverse');
    expect(variantFor('c', null, undefined)).toBe('normal');
  });
});
