// Quién ha entrado. Se pregunta a la API al abrir la app y se guarda aquí para todas las pantallas.

import { useSyncExternalStore } from 'react';
import { api, onUnauthorized } from './api';
import { deleteDatabases } from './db';

export interface SessionUser {
  id: string;
  username: string;
  email: string;
}

export type Session =
  | { state: 'loading' }
  | { state: 'offline' }
  | { state: 'signed-out' }
  | { state: 'signed-in'; user: SessionUser };

let current: Session = { state: 'loading' };
const listeners = new Set<() => void>();

function set(next: Session) {
  current = next;
  for (const listener of listeners) listener();
}

onUnauthorized(() => set({ state: 'signed-out' }));

export async function refreshSession(): Promise<void> {
  try {
    const { user } = await api<{ user: SessionUser | null }>('GET', '/auth/session');
    set(user ? { state: 'signed-in', user } : { state: 'signed-out' });
  } catch {
    // Si ya se sabía quién era, un corte de conexión no lo saca de la app.
    if (current.state !== 'signed-in') set({ state: 'offline' });
  }
}

export async function signIn(email: string, password: string): Promise<void> {
  await api('POST', '/auth/sign-in', { email, password });
  await refreshSession();
}

/** Sale de la cuenta y borra su copia de este navegador. */
export async function signOut(everywhere = false): Promise<void> {
  await api('POST', everywhere ? '/auth/sign-out-everywhere' : '/auth/sign-out', {});
  await forgetAccount();
}

/** Borra la cuenta para siempre, y su copia de este navegador. */
export async function deleteAccount(password: string): Promise<void> {
  await api('POST', '/auth/delete-account', { password });
  await forgetAccount();
}

async function forgetAccount(): Promise<void> {
  set({ state: 'signed-out' });
  // Las cartas elegidas para una imagen o unos proxies.
  sessionStorage.clear();
  await deleteDatabases();
}

export function getSession(): Session {
  return current;
}

export function subscribeSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSession(): Session {
  return useSyncExternalStore(subscribeSession, getSession);
}
