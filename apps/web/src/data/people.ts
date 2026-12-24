// Tus amigos y solicitudes. Los comparten la pantalla de amigos y la barra, que avisa de las que tienes
// sin contestar.

import type { People, Person, Privacy } from '@pokehub/domain/social';
import { useEffect, useSyncExternalStore } from 'react';
import { api } from './api';
import { getSession, subscribeSession } from './session';

let people: People | null = null;
const listeners = new Set<() => void>();

function set(next: People | null) {
  people = next;
  for (const listener of listeners) listener();
}

subscribeSession(() => {
  if (getSession().state !== 'signed-in') set(null);
});

export async function refreshPeople(): Promise<void> {
  const next = await api<People>('GET', '/me/people');
  // Si todo sigue igual, las pantallas que dependen de esto no tienen que hacer nada.
  if (JSON.stringify(next) !== JSON.stringify(people)) set(next);
}

/** Tus relaciones, o null mientras llegan. */
export function usePeople(): People | null {
  useEffect(() => {
    // Si ahora no hay conexión, se vuelve a pedir al volver a la app.
    const load = () => {
      if (getSession().state !== 'signed-in' || document.visibilityState !== 'visible') return;
      void refreshPeople().catch(() => undefined);
    };
    load();
    document.addEventListener('visibilitychange', load);
    return () => document.removeEventListener('visibilitychange', load);
  }, []);
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => people,
  );
}

export async function searchPeople(query: string): Promise<Person[]> {
  const q = encodeURIComponent(query);
  return (await api<{ people: Person[] }>('GET', `/me/people/search?q=${q}`)).people;
}

// Cada acción devuelve cómo quedan todas las relaciones.

export async function requestFriend(username: string): Promise<void> {
  set(await api<People>('PUT', `/me/friends/${username}`, {}));
}

export async function acceptFriend(username: string): Promise<void> {
  set(await api<People>('POST', `/me/friends/${username}/accept`, {}));
}

/** Dejar de ser amigos, rechazar una solicitud o cancelar la que mandaste. */
export async function removeFriend(username: string): Promise<void> {
  set(await api<People>('DELETE', `/me/friends/${username}`));
}

export async function blockPerson(username: string): Promise<void> {
  set(await api<People>('PUT', `/me/blocks/${username}`, {}));
}

export async function unblockPerson(username: string): Promise<void> {
  set(await api<People>('DELETE', `/me/blocks/${username}`));
}

export async function savePrivacy(changes: Partial<Privacy>): Promise<void> {
  set(await api<People>('PATCH', '/me/people/privacy', changes));
}
