// Ajustes de cada persona y los valores que puede tener cada uno. Cómo se aplican (textos, colores,
// letra) es cosa de la web; aquí solo está qué se guarda.

export const LANGUAGES = ['es', 'en', 'de', 'fr', 'it', 'pt'] as const;
export type Language = (typeof LANGUAGES)[number];

export function isLanguage(value: unknown): value is Language {
  return LANGUAGES.includes(value as Language);
}

export const THEMES = ['light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

/** `system` es la del sistema; las otras dos están pensadas para leer mejor. */
export const FONTS = ['system', 'atkinson', 'opendyslexic'] as const;
export type Font = (typeof FONTS)[number];

export const FONT_SIZES = ['small', 'normal', 'large', 'xlarge'] as const;
export type FontSize = (typeof FONT_SIZES)[number];

export interface Settings {
  id: 'settings';
  playerName: string;
  /** Si es true, los datos se guardan también en un archivo del ordenador (ver server/dataFile.ts). */
  saveToDisk?: boolean;
  /** Torneo en curso: las partidas nuevas se guardan en él. */
  activeTournamentId?: string | null;
  /** Idioma de la app. Sin él, o null, se usa el del navegador. */
  language?: Language | null;
  /** Tema claro u oscuro. Sin él, o null, se usa el del sistema. */
  theme?: Theme | null;
  /** Si suenan los efectos. Sin él, o null, suenan. */
  sound?: boolean | null;
  /** Volumen de los efectos, de 0 a 1. Sin él, o null, a medias. */
  soundVolume?: number | null;
  /** Tipo de letra. Sin él, o null, la del sistema. */
  font?: Font | null;
  /** Tamaño de la letra. Sin él, o null, el normal. */
  fontSize?: FontSize | null;
}
