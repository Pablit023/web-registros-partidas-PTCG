// La forma de las partidas compartidas. Lo que no está aquí no puede salir de la API.

import { z } from 'zod';

export const icons = z.array(z.string());

export const sharedGame = z.object({
  playedAt: z.string(),
  result: z.enum(['win', 'loss', 'tie']).nullable(),
  deckName: z.string(),
  deckIcons: icons,
  opponentDeck: z.object({ name: z.string(), icons }).nullable(),
  wentFirst: z.boolean().nullable(),
  turns: z.number().nullable(),
});

/** Sin el log: se pide aparte, de una en una. */
export const sharedReplay = sharedGame.extend({ id: z.uuid(), owner: z.string() });
