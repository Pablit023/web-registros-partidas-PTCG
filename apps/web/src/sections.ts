// Las secciones de la app. De aquí salen el menú de inicio y la barra: una sección nueva se añade
// una sola vez.

import type { Messages } from './i18n';

export type SectionId = 'games' | 'decks' | 'cards' | 'create' | 'people';
type NavLabel = Exclude<keyof Messages['nav'], 'groups'>;

export interface SectionLink {
  to: string;
  label: NavLabel;
  /** Si solo se marca como activa en su dirección exacta, no en las que cuelgan de ella. */
  end?: boolean;
}

export interface Section {
  id: SectionId;
  /** El primero es al que lleva su tarjeta del inicio. */
  links: [SectionLink, ...SectionLink[]];
}

export const SECTIONS: Section[] = [
  {
    id: 'games',
    links: [
      { to: '/partidas', label: 'history', end: true },
      { to: '/partidas/nueva', label: 'newGame' },
      { to: '/torneos', label: 'tournaments' },
      { to: '/estadisticas', label: 'stats' },
      { to: '/meta', label: 'meta' },
    ],
  },
  { id: 'decks', links: [{ to: '/mazos', label: 'decks' }] },
  {
    id: 'cards',
    links: [
      { to: '/cartas', label: 'cards' },
      { to: '/coleccion', label: 'collection' },
      { to: '/wants', label: 'wants' },
    ],
  },
  {
    id: 'create',
    links: [
      { to: '/imagenes', label: 'images' },
      { to: '/proxies', label: 'proxies' },
    ],
  },
  {
    id: 'people',
    links: [
      { to: '/perfil', label: 'myProfile' },
      { to: '/amigos', label: 'friends' },
      { to: '/perfiles', label: 'profiles' },
    ],
  },
];
