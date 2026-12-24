import type { Pick } from '@pokehub/domain/picks';
import { useState } from 'react';
import { getSession } from '../../data/session';

/** Las cartas elegidas en una pantalla. Aguantan una recarga, pero no salen de esta pestaña. */
export function usePicks(screen: string): [Pick[], (change: (picks: Pick[]) => Pick[]) => void] {
  const session = getSession();
  const key = `elegidas:${screen}:${session.state === 'signed-in' ? session.user.id : ''}`;
  const [picks, setPicks] = useState<Pick[]>(() => {
    try {
      return JSON.parse(sessionStorage.getItem(key) ?? '[]') as Pick[];
    } catch {
      return [];
    }
  });
  function change(update: (picks: Pick[]) => Pick[]) {
    setPicks((before) => {
      const next = update(before);
      try {
        sessionStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Sin sitio, o en modo privado: se pierden al recargar.
      }
      return next;
    });
  }
  return [picks, change];
}
