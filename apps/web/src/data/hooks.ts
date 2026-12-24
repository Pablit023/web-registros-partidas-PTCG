// Lecturas en vivo de la base de datos: las pantallas se actualizan solas cuando algo cambia.

import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { type CollectionItem, countByCard } from '@pokehub/domain/collection';
import type { Archetype, Deck, Game, Profile, Tournament } from '@pokehub/domain/types';
import type { Want } from '@pokehub/domain/wants';
import { db } from './db';

export function useDecks(): Deck[] | undefined {
  return useLiveQuery(() => db.decks.orderBy('name').toArray(), []);
}

export function useCurrentDeck(): Deck | null | undefined {
  return useLiveQuery(
    async () => (await db.decks.filter((deck) => deck.isCurrent).first()) ?? null,
    [],
  );
}

export function useGames(): Game[] | undefined {
  return useLiveQuery(() => db.games.orderBy('playedAt').reverse().toArray(), []);
}

export function useGame(id: string | undefined): Game | null | undefined {
  return useLiveQuery(async () => (id ? ((await db.games.get(id)) ?? null) : null), [id]);
}

export function useArchetypes(): Archetype[] | undefined {
  return useLiveQuery(() => db.archetypes.orderBy('name').toArray(), []);
}

export function usePlayerName(): string {
  return useLiveQuery(async () => (await db.settings.get('settings'))?.playerName, []) ?? '';
}

export function useProfiles(): Profile[] | undefined {
  return useLiveQuery(() => db.profiles.toArray(), []);
}

/** Las claves de los perfiles marcados como amigos. */
export function useFriendIds(): Set<string> {
  const ids = useLiveQuery(
    () => db.profiles.filter((profile) => Boolean(profile.isFriend)).primaryKeys(),
    [],
  );
  return useMemo(() => new Set(ids as string[] | undefined), [ids]);
}

export function useProfile(id: string | undefined): Profile | null | undefined {
  return useLiveQuery(async () => (id ? ((await db.profiles.get(id)) ?? null) : null), [id]);
}

export function useCollection(): CollectionItem[] | undefined {
  return useLiveQuery(() => db.collection.toArray(), []);
}

/** Cuántas copias tienes de cada carta. */
export function useOwned(): Map<string, number> {
  const items = useCollection();
  return useMemo(() => countByCard(items ?? []), [items]);
}

/** Los montones que tienes de una carta. */
export function useOwnedPiles(cardId: string): CollectionItem[] | undefined {
  return useLiveQuery(() => db.collection.where('cardId').equals(cardId).toArray(), [cardId]);
}

/** Las cartas que buscas, las últimas primero. */
export function useWants(): Want[] | undefined {
  return useLiveQuery(async () => {
    const wants = await db.wants.toArray();
    return wants.sort((a, b) => b.addedAt.localeCompare(a.addedAt) || a.id.localeCompare(b.id));
  }, []);
}

/** Lo que buscas de una carta: null si no está en tus wants. */
export function useWant(cardId: string): Want | null | undefined {
  return useLiveQuery(async () => (await db.wants.get(cardId)) ?? null, [cardId]);
}

export function useTournaments(): Tournament[] | undefined {
  return useLiveQuery(() => db.tournaments.orderBy('startedAt').reverse().toArray(), []);
}

export function useTournament(id: string | undefined): Tournament | null | undefined {
  return useLiveQuery(async () => (id ? ((await db.tournaments.get(id)) ?? null) : null), [id]);
}

/** El torneo en curso, o null si no hay modo torneo. */
export function useActiveTournament(): Tournament | null | undefined {
  return useLiveQuery(async () => {
    const id = (await db.settings.get('settings'))?.activeTournamentId;
    return id ? ((await db.tournaments.get(id)) ?? null) : null;
  }, []);
}
