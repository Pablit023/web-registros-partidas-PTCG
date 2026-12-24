// La copia local de los datos de la cuenta, en IndexedDB (Dexie). Las pantallas leen de aquí, así que
// van rápido y se pueden mirar sin conexión; los cambios se hacen en store.ts, que pasa por la API.

import Dexie, { type EntityTable } from 'dexie';
import type { CollectionItem } from '@pokehub/domain/collection';
import type { Archetype, Deck, Game, Profile, Settings, Tournament } from '@pokehub/domain/types';
import type { Want } from '@pokehub/domain/wants';

/** La foto de una carta, descargada de TCGdex. No va en la copia de seguridad: se vuelve a bajar. */
export interface StoredCardImage {
  /** Expansión y número: "TEF|144". */
  key: string;
  blob: Blob;
}

/** Hasta qué cambio de la cuenta llega esta copia. */
interface SyncState {
  id: 'sync';
  revision: number;
}

const PREFIX = 'pokehub-';

export class AccountDatabase extends Dexie {
  decks!: EntityTable<Deck, 'id'>;
  games!: EntityTable<Game, 'id'>;
  archetypes!: EntityTable<Archetype, 'id'>;
  settings!: EntityTable<Settings, 'id'>;
  tournaments!: EntityTable<Tournament, 'id'>;
  profiles!: EntityTable<Profile, 'id'>;
  collection!: EntityTable<CollectionItem, 'id'>;
  wants!: EntityTable<Want, 'id'>;
  cardImages!: EntityTable<StoredCardImage, 'key'>;
  sync!: EntityTable<SyncState, 'id'>;

  constructor(name: string) {
    super(name);
    this.version(1).stores({
      decks: 'id, name, isCurrent',
      games: 'id, playedAt, status, deckId, archetypeId, tournamentId',
      archetypes: 'id, name',
      settings: 'id',
      tournaments: 'id, startedAt',
      profiles: 'id, username',
      cardImages: 'key',
      sync: 'id',
    });
    this.version(2).stores({ collection: 'id, cardId' });
    this.version(3).stores({ wants: 'id' });
  }
}

/** La base de quien ha entrado. Antes de entrar está vacía. */
export let db = new AccountDatabase(`${PREFIX}sin-cuenta`);

/**
 * Cambia a la base de una cuenta y borra las de las demás: en un ordenador compartido no se queda la
 * copia de otra persona. Sus datos siguen en su cuenta.
 */
export async function openDatabase(userId: string): Promise<void> {
  const name = PREFIX + userId;
  if (db.name !== name) {
    db.close();
    db = new AccountDatabase(name);
  }
  await deleteDatabases(name);
}

/** Borra las copias locales, menos la de `keep`. */
export async function deleteDatabases(keep?: string): Promise<void> {
  const names = await Dexie.getDatabaseNames();
  const old = names.filter((name) => name.startsWith(PREFIX) && name !== keep);
  if (keep === undefined) {
    db.close();
    db = new AccountDatabase(`${PREFIX}sin-cuenta`);
  }
  await Promise.all(old.map((name) => Dexie.delete(name)));
}

export function newId(): string {
  return crypto.randomUUID();
}
