import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearCardImageCache, imageLookup, imageOf, loadCardImages } from './cardImages';

const IMG = 'https://assets.tcgdex.net';

function fakeTcgdex() {
  return vi.fn(async (url: string) => {
    const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
    if (url.endsWith('abbreviation.official=TEF')) return json([{ id: 'sv05' }]);
    if (url.endsWith('abbreviation.official=SVE')) return json([{ id: 'sve' }]);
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
    if (url.endsWith('/en/sets/sve'))
      return json({ cards: [{ localId: '2', image: `${IMG}/en/sv/sve/2` }] });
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

  it('las energías básicas sin expansión son las de SVE', () => {
    expect(imageLookup({ name: 'Basic {R} Energy', set: '', number: '' })).toEqual({
      set: 'SVE',
      number: '2',
    });
    expect(imageLookup({ name: 'Professor Research', set: '', number: '' })).toBeNull();
  });
});

describe('loadCardImages', () => {
  beforeEach(clearCardImageCache);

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
      `${IMG}/en/sv/sve/2/low.webp`,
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
