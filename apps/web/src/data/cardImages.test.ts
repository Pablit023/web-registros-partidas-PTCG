import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { imageLookup, imageOf, loadCardImages, saveCardImages } from './cardImages';
import { db } from './db';
import { clearTcgdexCache } from './tcgdex';

const IMG = 'https://assets.tcgdex.net';

function fakeTcgdex() {
  return vi.fn(async (url: string) => {
    const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
    if (url.endsWith('abbreviation.official=TEF')) return json([{ id: 'sv05' }]);
    if (url.includes('abbreviation.official=')) return json([]);
    if (url.endsWith('/es/sets/sv05'))
      return json({
        cards: [{ localId: '144', image: `${IMG}/es/sv/sv05/144` }, { localId: '20' }],
      });
    if (url.endsWith('/en/sets/sv05'))
      return json({
        cards: [
          { localId: '144', image: `${IMG}/en/sv/sv05/144` },
          { localId: '020', image: `${IMG}/en/sv/sv05/020` },
        ],
      });
    if (url.startsWith(IMG) && url.endsWith('/low.webp'))
      return new Response(new Blob([url], { type: 'image/webp' }));
    return json({}, 404);
  });
}

describe('imageLookup', () => {
  it('usa la expansión y el número, sin ceros delante', () => {
    expect(imageLookup({ name: 'Pokochos', set: 'TEF', number: '0144' })).toEqual({
      set: 'TEF',
      number: '144',
    });
  });

  it('las Energías básicas van por tipo, tengan expansión o no', () => {
    const fire = { set: 'BASIC', number: 'Fuego' };
    expect(imageLookup({ name: 'Basic {R} Energy', set: 'SVE', number: '2' })).toEqual(fire);
    expect(imageLookup({ name: 'Basic Fire Energy', set: 'MEE', number: '10' })).toEqual(fire);
    expect(imageLookup({ name: 'Fire Energy', set: '', number: '' })).toEqual(fire);
    expect(imageLookup({ name: 'Professor Research', set: '', number: '' })).toBeNull();
  });
});

describe('loadCardImages', () => {
  beforeEach(clearTcgdexCache);

  it('prefiere la foto en español y, si no hay, usa la inglesa', async () => {
    const fetchFn = fakeTcgdex();
    const cards = [
      { name: 'Buddy-Buddy Poffin', set: 'TEF', number: '144' },
      { name: 'Otra', set: 'TEF', number: '20' },
      { name: 'Fire Energy', set: '', number: '' },
      { name: 'Unknown Card', set: 'XYZ', number: '1' },
    ];
    const images = await loadCardImages(cards, fetchFn);
    expect(cards.map((card) => imageOf(images, card))).toEqual([
      `${IMG}/es/sv/sv05/144/low.webp`,
      `${IMG}/en/sv/sv05/020/low.webp`,
      `${IMG}/es/swsh/swsh12.5/153/low.webp`,
      undefined,
    ]);
  });

  it('pide cada expansión una sola vez', async () => {
    const fetchFn = fakeTcgdex();
    await loadCardImages([{ name: 'A', set: 'TEF', number: '144' }], fetchFn);
    await loadCardImages([{ name: 'B', set: 'TEF', number: '20' }], fetchFn);
    expect(fetchFn.mock.calls.filter(([url]) => url.includes('/sets/sv05'))).toHaveLength(2);
  });

  it('sin conexión devuelve las cartas sin foto', async () => {
    const fetchFn = vi.fn(async () => {
      throw new Error('offline');
    });
    const images = await loadCardImages([{ name: 'A', set: 'TEF', number: '144' }], fetchFn);
    expect(images.size).toBe(0);
  });
});

describe('saveCardImages', () => {
  beforeEach(async () => {
    clearTcgdexCache();
    await db.cardImages.clear();
  });

  it('guarda en local las fotos del mazo y no vuelve a bajar las que ya tiene', async () => {
    const fetchFn = fakeTcgdex();
    const cards = [
      { name: 'Buddy-Buddy Poffin', set: 'TEF', number: '144' },
      { name: 'Fire Energy', set: '', number: '' },
      { name: 'Unknown Card', set: 'XYZ', number: '1' },
    ];
    expect(await saveCardImages(cards, fetchFn)).toBe(2);
    const stored = await db.cardImages.get('TEF|144');
    expect(await stored?.blob.text()).toBe(`${IMG}/es/sv/sv05/144/low.webp`);
    expect(await db.cardImages.count()).toBe(2);

    fetchFn.mockClear();
    expect(await saveCardImages(cards.slice(0, 2), fetchFn)).toBe(0);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('sin conexión no guarda nada y no falla', async () => {
    const fetchFn = vi.fn(async () => {
      throw new Error('offline');
    });
    expect(await saveCardImages([{ name: 'A', set: 'TEF', number: '144' }], fetchFn)).toBe(0);
    expect(await db.cardImages.count()).toBe(0);
  });
});
