import type { HandGoal } from '@pokehub/domain/hands';
import { useState } from 'react';

const EMPTY: HandGoal[] = [{ keys: [], min: 1 }];

/** Lo que se busca con cada mazo. Aguanta una recarga, pero no sale de esta pestaña. */
export function useGoals(
  deckId: string,
  cardKeys: string[],
): [HandGoal[], (goals: HandGoal[]) => void] {
  const key = `manos:${deckId}`;
  const [goals, setGoals] = useState<HandGoal[]>(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) ?? '[]') as HandGoal[];
      // El mazo puede haber cambiado desde entonces.
      const valid = saved.map((goal) => ({
        ...goal,
        keys: goal.keys.filter((one) => cardKeys.includes(one)),
      }));
      return valid.length > 0 ? valid : EMPTY;
    } catch {
      return EMPTY;
    }
  });
  return [
    goals,
    (next) => {
      setGoals(next);
      try {
        sessionStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Sin sitio, o en modo privado: se pierde al recargar.
      }
    },
  ];
}
