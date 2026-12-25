import { describe, expect, it } from 'vitest';
import {
  addPicks,
  countCopies,
  imageLayout,
  MAX_COPIES,
  MAX_PICKS,
  movePick,
  type Pick,
  pickSheets,
  setPickQuantity,
  suggestedColumns,
  wideColumns,
} from './picks';

const pick = (id: string, quantity = 1): Pick => ({ id, name: id, detail: '', quantity });
const ids = (picks: Pick[]) => picks.map((p) => p.id).join('');

describe('cartas elegidas', () => {
  it('añadir una que ya está suma copias y no la mueve', () => {
    const picks = addPicks([pick('a'), pick('b')], [pick('a', 2), pick('c')]);
    expect(picks.map((p) => [p.id, p.quantity])).toEqual([
      ['a', 3],
      ['b', 1],
      ['c', 1],
    ]);
  });

  it('tiene un máximo de cartas y de copias', () => {
    const many = Array.from({ length: MAX_PICKS + 5 }, (_, i) => pick(String(i)));
    expect(addPicks([], many)).toHaveLength(MAX_PICKS);
    expect(addPicks([pick('a', MAX_COPIES)], [pick('a')])[0]?.quantity).toBe(MAX_COPIES);
  });

  it('cambia copias, quita con 0 y mueve sin salirse', () => {
    const picks = [pick('a'), pick('b'), pick('c')];
    expect(countCopies(setPickQuantity(picks, 'b', 4))).toBe(6);
    expect(ids(setPickQuantity(picks, 'b', 0))).toBe('ac');
    expect(ids(movePick(picks, 'c', -1))).toBe('acb');
    expect(ids(movePick(picks, 'a', 1))).toBe('bac');
    expect(ids(movePick(picks, 'a', -1))).toBe('abc');
  });

  it('un mazo de 60 cartas ocupa 7 hojas de 9', () => {
    const sheets = pickSheets([pick('a', 40), pick('b', 20)], 9);
    expect(sheets.map((sheet) => sheet.length)).toEqual([9, 9, 9, 9, 9, 9, 6]);
  });
});

describe('imagen', () => {
  const sizes = { header: 160, footer: 80 };

  it('las cartas no se pisan ni se salen', () => {
    const { width, height, cardWidth, cardHeight, cells } = imageLayout(23, 5, sizes);
    expect(cells).toHaveLength(23);
    expect(cells[5]?.y).toBeGreaterThan((cells[0]?.y ?? 0) + cardHeight);
    expect(cells[1]?.x).toBeGreaterThan((cells[0]?.x ?? 0) + cardWidth);
    for (const { x, y } of cells) {
      expect(x).toBeGreaterThan(0);
      expect(x + cardWidth).toBeLessThan(width);
      expect(y + cardHeight).toBeLessThan(height);
    }
  });

  it('nunca pasa de lo que admite un móvil', () => {
    for (const columns of [1, 2, 5, 10]) {
      const { width, height, scale } = imageLayout(MAX_PICKS, columns, sizes);
      expect(width * height * scale * scale).toBeLessThanOrEqual(16_000_001);
      expect(height * scale).toBeLessThanOrEqual(8_001);
    }
  });

  it('sugiere columnas según las cartas', () => {
    expect([1, 4, 9, 25, 100].map(suggestedColumns)).toEqual([1, 2, 3, 5, 5]);
    expect([1, 4, 24, 60].map(wideColumns)).toEqual([2, 4, 9, 10]);
  });
});
