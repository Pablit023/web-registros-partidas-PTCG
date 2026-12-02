import { describe, expect, it } from 'vitest';
import { FONT_SIZE_PX, FONT_SIZES, isFont, isFontSize } from './typography';

describe('isFont', () => {
  it('solo acepta las letras de la app', () => {
    expect(isFont('system')).toBe(true);
    expect(isFont('atkinson')).toBe(true);
    expect(isFont('opendyslexic')).toBe(true);
    expect(isFont('comic-sans')).toBe(false);
    expect(isFont(null)).toBe(false);
  });
});

describe('isFontSize', () => {
  it('solo acepta los tamaños de la app', () => {
    for (const size of FONT_SIZES) expect(isFontSize(size)).toBe(true);
    expect(isFontSize('huge')).toBe(false);
    expect(isFontSize('')).toBe(false);
  });
});

describe('FONT_SIZE_PX', () => {
  it('va de menor a mayor, y el normal es el de siempre', () => {
    const px = FONT_SIZES.map((size) => FONT_SIZE_PX[size]);
    expect(px).toEqual([...px].sort((a, b) => a - b));
    expect(FONT_SIZE_PX.normal).toBe(15);
  });
});
