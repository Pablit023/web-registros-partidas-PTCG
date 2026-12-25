// Las secciones de la app. De aquí salen el menú de inicio, la barra de arriba y las páginas de cada
// una: una sección nueva se añade una sola vez.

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
  /** El primero es el que se abre al entrar en la sección. */
  links: [SectionLink, ...SectionLink[]];
}

export const SECTIONS: Section[] = [
  {
    id: 'games',
    links: [
      { to: '/partidas', label: 'history', end: true },
      { to: '/partidas/nueva', label: 'newGame' },
      { to: '/repeticiones', label: 'replays' },
      { to: '/torneos', label: 'tournaments' },
      { to: '/estadisticas', label: 'stats' },
    ],
  },
  {
    id: 'decks',
    links: [
      { to: '/mazos', label: 'decks' },
      { to: '/manos', label: 'hands' },
      { to: '/meta', label: 'meta' },
    ],
  },
  {
    id: 'cards',
    links: [
      { to: '/coleccion', label: 'collection' },
      { to: '/cartas', label: 'cards' },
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

/** La sección a la que pertenece una dirección. El inicio y los ajustes no son de ninguna. */
export function sectionOf(pathname: string): Section | undefined {
  return SECTIONS.find((section) =>
    section.links.some(({ to }) => pathname === to || pathname.startsWith(`${to}/`)),
  );
}
