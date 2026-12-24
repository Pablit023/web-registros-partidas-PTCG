// Los datos de antes de las cuentas, que vivían solo en este navegador. Se leen para llevarlos a la
// cuenta y no se tocan: si algo sale mal, siguen donde estaban.

import { withSeedIcons } from '@pokehub/domain/metaSeed';
import type { Backup } from '@pokehub/domain/sync';
import type { Archetype, Deck, Game, Profile, Settings, Tournament } from '@pokehub/domain/types';
import Dexie from 'dexie';

export const LEGACY_NAME = 'registro-partidas-ptcg';

/** Lee los datos antiguos de este navegador, o null si no hay partidas ni mazos. */
export async function readLegacyData(name = LEGACY_NAME): Promise<Backup | null> {
  // Abrir una base que no existe la crearía.
  if (!(await Dexie.exists(name))) return null;
  // Sin indicar versión se abre tal y como la dejó la app, sea la que sea.
  const old = new Dexie(name);
  try {
    await old.open();
    const read = async <T>(table: string): Promise<T[]> =>
      old.tables.some((t) => t.name === table) ? old.table<T>(table).toArray() : [];
    const [decks, games, archetypes, settings, tournaments, profiles] = await Promise.all([
      read<Deck>('decks'),
      read<Game>('games'),
      read<Archetype>('archetypes'),
      read<Settings>('settings'),
      read<Tournament>('tournaments'),
      read<Profile>('profiles'),
    ]);
    if (decks.length === 0 && games.length === 0) return null;
    return {
      app: 'registro-partidas-ptcg',
      version: 1,
      exportedAt: new Date().toISOString(),
      decks,
      games,
      archetypes: archetypes.map(withSeedIcons),
      settings,
      tournaments,
      profiles,
    };
  } finally {
    old.close();
  }
}
