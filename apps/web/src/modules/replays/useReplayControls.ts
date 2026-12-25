import type { Replay, StepKind } from '@pokehub/domain/replay';
import { useCallback, useEffect, useMemo, useState } from 'react';

export const SPEEDS = ['0.5', '1', '2'] as const;
export type Speed = (typeof SPEEDS)[number];

/** Cuánto se queda cada jugada a velocidad normal: las que hay que mirar con calma, más. */
const STEP_MS = 1500;
const LONGER: Partial<Record<StepKind, number>> = { setup: 2500, attack: 2600, knockout: 2200 };

/** Por dónde va una repetición, y cómo se mueve: botones, teclado y reproducción sola. */
export function useReplayControls(replay: Replay) {
  const { steps } = replay;
  const last = steps.length - 1;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>('1');

  /** Dónde empieza cada turno, con la preparación delante. */
  const turnStarts = useMemo(
    () => steps.flatMap((step, i) => (i === 0 || step.turn !== steps[i - 1]?.turn ? [i] : [])),
    [steps],
  );

  /** Ir a una jugada a mano para la reproducción, para poder mirarla. */
  const goTo = useCallback(
    (next: number) => {
      setPlaying(false);
      setIndex(Math.max(0, Math.min(last, next)));
    },
    [last],
  );
  const nextTurn = useCallback(
    () => goTo(turnStarts.find((start) => start > index) ?? last),
    [goTo, turnStarts, index, last],
  );
  // Si ya se ha avanzado en el turno, primero a su principio.
  const previousTurn = useCallback(
    () => goTo(turnStarts.filter((start) => start < index).at(-1) ?? 0),
    [goTo, turnStarts, index],
  );
  const toggle = useCallback(() => {
    if (!playing && index === last) setIndex(0);
    setPlaying(!playing);
  }, [playing, index, last]);

  const isRunning = playing && index < last;
  useEffect(() => {
    if (!isRunning) return;
    const wait = (LONGER[steps[index]?.kind ?? 'other'] ?? STEP_MS) / Number(speed);
    const timer = setTimeout(() => setIndex(index + 1), wait);
    return () => clearTimeout(timer);
  }, [isRunning, index, speed, steps]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement;
      // Donde se escribe o se elige, las teclas ya hacen algo.
      if (
        target.closest('input:not([type="range"]), textarea, select, dialog, [role="radiogroup"]')
      )
        return;
      if (event.key === ' ' && target.closest('button, a')) return;
      const action = {
        ArrowLeft: event.shiftKey ? previousTurn : () => goTo(index - 1),
        ArrowRight: event.shiftKey ? nextTurn : () => goTo(index + 1),
        Home: () => goTo(0),
        End: () => goTo(last),
        ' ': toggle,
      }[event.key];
      if (!action) return;
      event.preventDefault();
      action();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [goTo, index, last, nextTurn, previousTurn, toggle]);

  return {
    index,
    last,
    playing: isRunning,
    speed,
    setSpeed,
    goTo,
    toggle,
    nextTurn,
    previousTurn,
    turnStarts,
  };
}
