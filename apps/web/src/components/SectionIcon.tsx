import type { SectionId } from '../sections';

/** El dibujo de cada sección, con trazos sencillos que toman el color del texto. */
const PATHS: Record<SectionId, string> = {
  // Una Poké Ball.
  games: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h6m6 0h6M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  // Una baraja.
  decks: 'M8 7h11v14H8zM5 17V4h11',
  // Una lupa sobre una carta.
  cards: 'M12 21H5V3h13v7M8 7h7M16 13a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm2.6 6 2.4 2.4',
  // Una imagen.
  create: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15.5 8.5h.01',
  // Dos personas.
  people:
    'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM3 20c0-3.5 2.5-6 6-6s6 2.5 6 6M16 4.5a3.5 3.5 0 0 1 0 6M17.5 14.5c2.2.8 3.5 2.8 3.5 5.5',
};

export function SectionIcon({ id }: { id: SectionId }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={24}
      height={24}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[id]} />
    </svg>
  );
}
