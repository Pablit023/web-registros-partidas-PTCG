import type { Replay, ReplayStep, StepKind } from '@pokehub/domain/replay';
import { useEffect, useRef, useState } from 'react';
import { Segmented } from '../../components/Segmented';
import { useT } from '../../i18n';
import { STEP_ICONS } from './stepIcons';

/** Las que deciden la partida. */
const KEY_MOMENTS: StepKind[] = ['setup', 'attack', 'knockout', 'prize', 'result'];

/** Todas las jugadas por turnos. Al pulsar una, el tablero va a ella. */
export function PlayList({
  replay,
  names,
  index,
  textOf,
  onGoTo,
}: {
  replay: Replay;
  names: [string, string];
  index: number;
  textOf: (text: string) => string;
  onGoTo: (index: number) => void;
}) {
  const t = useT();
  const [filter, setFilter] = useState<'all' | 'key'>('all');
  const list = useRef<HTMLDivElement>(null);

  // La lista sigue a la jugada sin mover la página.
  useEffect(() => {
    const box = list.current;
    const current = box?.querySelector<HTMLElement>('[aria-current]');
    if (!box || !current) return;
    const top = current.offsetTop - box.offsetTop;
    box.scrollTo({ top: top - box.clientHeight / 2, behavior: 'smooth' });
  }, [index, filter]);

  const turns = new Map<number, { step: ReplayStep; i: number }[]>();
  replay.steps.forEach((step, i) => {
    const plays = turns.get(step.turn) ?? [];
    if (filter === 'all' || KEY_MOMENTS.includes(step.kind)) plays.push({ step, i });
    turns.set(step.turn, plays);
  });
  // Con el filtro puesto, la marcada es la última que ya ha pasado.
  const shown = [...turns.values()].flat().map(({ i }) => i);
  const current = shown.filter((i) => i <= index).at(-1);

  return (
    <section className="card replay-plays">
      <Segmented
        label={t.replay.plays}
        options={[
          { value: 'all', label: t.replay.allPlays },
          { value: 'key', label: t.replay.keyMoments },
        ]}
        value={filter}
        onChange={setFilter}
      />
      <div ref={list} className="replay-list">
        {[...turns].map(([turn, plays]) => {
          const side = replay.steps.find((step) => step.turn === turn)?.turnSide;
          if (plays.length === 0) return null;
          return (
            <section key={turn} className={side === 1 ? 'rival' : undefined}>
              {turn > 0 && (
                <h3>
                  {t.replay.turn(turn)}
                  {side != null && <span className="muted"> · {names[side]}</span>}
                </h3>
              )}
              <ol>
                {plays.map(({ step, i }) => (
                  <li key={i}>
                    <button
                      className={`kind-${step.kind}`}
                      aria-current={i === current ? 'step' : undefined}
                      onClick={() => onGoTo(i)}
                    >
                      <span aria-hidden="true">{STEP_ICONS[step.kind]}</span>
                      {textOf(step.text)}
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
      </div>
    </section>
  );
}
