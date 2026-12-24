// Los datos de una cuenta y cómo se cambian. La web guarda una copia para leer rápido y sin conexión,
// pero la que manda es la de la API: cada cambio pasa primero por ella.

import type { CollectionItem } from './collection';
import type { Settings } from './settings';
import type { Archetype, Deck, Game, Profile, Tournament } from './types';
import type { Want } from './wants';

/** Lo que se guarda de cada tabla. `profiles` son las fichas privadas de las personas con las que juegas. */
export interface AccountTables {
  decks: Deck;
  games: Game;
  archetypes: Archetype;
  tournaments: Tournament;
  profiles: Profile;
  collection: CollectionItem;
  wants: Want;
}

export type TableName = keyof AccountTables;

export const TABLE_NAMES = [
  'decks',
  'archetypes',
  'tournaments',
  'games',
  'profiles',
  'collection',
  'wants',
] as const satisfies readonly TableName[];

/** Los ajustes de la cuenta, sin la clave con la que se guardan en el navegador. */
export type AccountSettings = Omit<Settings, 'id'>;

/**
 * Un cambio. Al borrar un mazo del meta o un torneo, sus partidas dejan de apuntar a él; al marcar un
 * mazo como actual, los demás dejan de serlo. Los cambios de una misma petición se guardan todos o
 * ninguno.
 */
export type Change =
  | { [T in TableName]: { op: 'put'; table: T; value: AccountTables[T] } }[TableName]
  | { op: 'delete'; table: TableName; id: string }
  | { op: 'settings'; value: Partial<AccountSettings> };

/** Las tablas cuyo id no es un UUID, sino algo que sale de los propios datos. */
export const TEXT_ID_TABLES: readonly TableName[] = ['profiles', 'collection', 'wants'];

/** Cuántos cambios caben en una petición. */
export const MAX_CHANGES = 500;

/** Una copia de seguridad: todos los datos de la app en un JSON. */
export interface Backup {
  app: 'registro-partidas-ptcg';
  version: 1;
  exportedAt: string;
  decks: Deck[];
  games: Game[];
  archetypes: Archetype[];
  settings: Settings[];
  /** Las copias anteriores a los torneos no lo traen. */
  tournaments?: Tournament[];
  /** Las copias anteriores a los perfiles no lo traen: se rehacen desde las partidas. */
  profiles?: Profile[];
  /** Las copias anteriores a la colección no la traen. */
  collection?: CollectionItem[];
  /** Las copias anteriores a los wants no los traen. */
  wants?: Want[];
}
