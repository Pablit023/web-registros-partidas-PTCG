// Los logotipos que a TCGdex le faltan o tiene rotos. Los archivos están en public/logos.

import type { Language } from '../i18n';

/** Colecciones que salen dentro de una expansión: llevan el logotipo de ella. */
const PART_OF: Record<string, string> = {
  'swsh12.5gg': 'swsh12.5',
  swsh12tg: 'swsh12',
  swsh11tg: 'swsh11',
  swsh10tg: 'swsh10',
  swsh9tg: 'swsh9',
  'swsh4.5sv': 'swsh4.5',
  cel25cc: 'cel25',
  sma: 'sm115',
  exu: 'ex10',
  sve: 'sv01',
  xya: 'xy1',
  '30th-c': '30th',
};

/** El archivo de cada expansión. Los de TRANSLATED tienen uno por idioma. */
const FILES: Record<string, string> = {
  '30th': '30th',
  me05: 'me05',
  me06: 'me06',
  mee: 'mee',
  'sm7.5': 'sm7.5',
  'sm3.5': 'sm3.5',
  xy3: 'xy3',
  hgss3: 'hgss3',
  mep: 'promo',
  svp: 'promo',
  basep: 'promo',
  miscp: 'promo',
  '2024sv': 'dragon-discovery',
  '2023sv': 'match-battle',
  '2022swsh': 'match-battle',
  '2021swsh': 'mcdonalds',
  '2019sm': 'mcdonalds',
  '2018sm': 'mcdonalds',
  '2017sm': 'mcdonalds',
  '2016xy': 'mcdonalds',
  '2015xy': 'mcdonalds',
  '2014xy': 'mcdonalds',
  '2012bw': 'mcdonalds',
  '2011bw': 'mcdonalds',
  // Estas nunca tuvieron uno propio, o no se ha encontrado: el del juego.
  mfb: 'pokemon-tcg',
  bog: 'pokemon-tcg',
  'ex5.5': 'pokemon-tcg',
};
const TRANSLATED = ['30th', 'me05'];
/** "tk-xy-sy" es de los Kits de Entrenador de XY. */
const TRAINER_KIT = /^tk-(ex|dp|hs|bw|xy|sm)-/;

function fileOf(setId: string, language: Language): string | null {
  const kit = TRAINER_KIT.exec(setId)?.[1];
  if (kit) return `trainer-kit-${kit === 'hs' ? 'hgss' : kit}`;
  const file = FILES[setId];
  if (!file) return null;
  return TRANSLATED.includes(file) ? `${file}-${language}` : file;
}

/**
 * La dirección del logotipo de una expansión, o undefined si no hay. `tcgdexLogo` da el de TCGdex, que
 * llega sin formato.
 */
export function setLogo(
  setId: string,
  language: Language,
  tcgdexLogo: (setId: string) => string | undefined,
): string | undefined {
  const id = PART_OF[setId] ?? setId;
  const file = fileOf(id, language);
  if (file) return `/logos/${file}.webp`;
  const logo = tcgdexLogo(id);
  return logo && `${logo}.webp`;
}
