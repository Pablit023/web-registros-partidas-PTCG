// Letra de la app: el tipo de letra y su tamaño. Se eligen en Ajustes y se guardan en la base local.
// Como el tema, se apuntan también en localStorage para que la app arranque ya con esa letra: el
// script de index.html los lee antes de pintar nada. Las letras se sirven con la app (paquetes de
// Fontsource, ver main.tsx), sin pedir nada a internet, y el navegador solo descarga la que se usa.

/** `system` es la del sistema; las otras dos están pensadas para leer mejor. */
export const FONTS = ['system', 'atkinson', 'opendyslexic'] as const;
export type Font = (typeof FONTS)[number];

export const FONT_SIZES = ['small', 'normal', 'large', 'xlarge'] as const;
export type FontSize = (typeof FONT_SIZES)[number];

/** Tamaño base, en píxeles, de cada opción. Todo lo demás va en rem, así que crece con él. */
export const FONT_SIZE_PX: Record<FontSize, number> = {
  small: 13,
  normal: 15,
  large: 17,
  xlarge: 20,
};

/** El nombre de cada letra, que es el mismo en todos los idiomas (menos el de la del sistema). */
export const FONT_NAMES: Record<Exclude<Font, 'system'>, string> = {
  atkinson: 'Atkinson Hyperlegible',
  opendyslexic: 'OpenDyslexic',
};

const FONT_KEY = 'fuente';
const SIZE_KEY = 'tamano-letra';

export function isFont(value: unknown): value is Font {
  return FONTS.includes(value as Font);
}

export function isFontSize(value: unknown): value is FontSize {
  return FONT_SIZES.includes(value as FontSize);
}

function stored<T>(key: string, check: (value: unknown) => value is T): T | null {
  try {
    const value = localStorage.getItem(key);
    return check(value) ? value : null;
  } catch {
    return null;
  }
}

function store(key: string, value: string | null) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    // Sin localStorage la letra se aplica igual; al volver a abrir la trae la base local.
  }
}

function updateDocument(font: Font | null, size: FontSize | null) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.font = font ?? 'system';
  document.documentElement.dataset.fontSize = size ?? 'normal';
}

let font: Font | null = stored(FONT_KEY, isFont);
let size: FontSize | null = stored(SIZE_KEY, isFontSize);
updateDocument(font, size);

/** Cambia el tipo de letra. `null` vuelve a la del sistema. */
export function applyFont(next: Font | null): void {
  font = next === 'system' ? null : next;
  store(FONT_KEY, font);
  updateDocument(font, size);
}

/** Cambia el tamaño de la letra. `null` vuelve al normal. */
export function applyFontSize(next: FontSize | null): void {
  size = next === 'normal' ? null : next;
  store(SIZE_KEY, size);
  updateDocument(font, size);
}
