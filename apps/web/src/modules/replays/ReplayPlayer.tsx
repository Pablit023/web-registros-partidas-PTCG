import { HIDDEN_RIVAL, type Replay } from '@pokehub/domain/replay';
import type { DeckCard } from '@pokehub/domain/types';
import { useMemo } from 'react';
import { Segmented } from '../../components/Segmented';
import { getLocale, useT } from '../../i18n';
import { PlayList } from './PlayList';
import { ReplayBoard } from './ReplayBoard';
import { useNameImages } from './useNameImages';
import { SPEEDS, useReplayControls } from './useReplayControls';

/** El reproductor: el tablero, lo que pasa en cada jugada, los controles y la lista de jugadas. */
export function ReplayPlayer({ replay, deck }: { replay: Replay; deck?: DeckCard[] }) {
  const t = useT();
  const controls = useReplayControls(replay);
  const { index, last, goTo } = controls;
  const anyImage = useNameImages();
  const ownImage = useNameImages(deck);
  const images = useMemo(
    () => [ownImage, anyImage] as [typeof ownImage, typeof anyImage],
    [ownImage, anyImage],
  );
  const textOf = (text: string) => text.replaceAll(HIDDEN_RIVAL, t.replay.rival);
  const names = replay.players.map(textOf) as [string, string];
  const step = replay.steps[index];
  if (!step) return null;

  return (
    <div className="split replay">
      <div className="replay-main">
        <ReplayBoard
          replay={replay}
          index={index}
          isPlaying={controls.playing}
          textOf={textOf}
          names={names}
          images={images}
        />
        <div className="replay-panel">
          <Timeline replay={replay} index={index} onGoTo={goTo} />
          <div className="replay-controls">
            <span className="muted">
              {step.turn > 0 ? t.replay.turn(step.turn) : t.replay.setup}
              {' · '}
              {t.replay.position(index + 1, last + 1)}
            </span>
            <div className="replay-buttons">
              <Control
                label={t.replay.previousTurn}
                icon="previousTurn"
                disabled={index === 0}
                onClick={controls.previousTurn}
              />
              <Control
                label={t.replay.previous}
                icon="previous"
                disabled={index === 0}
                onClick={() => goTo(index - 1)}
              />
              <Control
                label={controls.playing ? t.replay.pause : t.replay.play}
                icon={controls.playing ? 'pause' : 'play'}
                primary
                onClick={controls.toggle}
              />
              <Control
                label={t.replay.next}
                icon="next"
                disabled={index === last}
                onClick={() => goTo(index + 1)}
              />
              <Control
                label={t.replay.nextTurn}
                icon="nextTurn"
                disabled={index === last}
                onClick={controls.nextTurn}
              />
            </div>
            <Segmented
              label={t.replay.speed}
              options={SPEEDS.map((value) => ({
                value,
                label: `${Number(value).toLocaleString(getLocale())}×`,
              }))}
              value={controls.speed}
              onChange={controls.setSpeed}
            />
          </div>
        </div>
      </div>
      <div className="split-end">
        <PlayList replay={replay} names={names} index={index} textOf={textOf} onGoTo={goTo} />
        <details className="card collapsible">
          <summary>
            <h2>{t.replay.helpTitle}</h2>
          </summary>
          <ul>
            {t.replay.help.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </details>
      </div>
    </div>
  );
}

const ICONS = {
  play: 'M7 4v16l13-8z',
  pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
  next: 'M9 5l8 7-8 7z',
  previous: 'M15 5l-8 7 8 7z',
  nextTurn: 'M5 5l8 7-8 7zM15 5h3v14h-3z',
  previousTurn: 'M19 5l-8 7 8 7zM6 5h3v14H6z',
};

function Control({
  label,
  icon,
  primary = false,
  disabled = false,
  onClick,
}: {
  label: string;
  icon: keyof typeof ICONS;
  primary?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className={primary ? 'primary' : undefined}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
        <path d={ICONS[icon]} />
      </svg>
    </button>
  );
}

/** La barra de la partida: cada turno con el color de quien juega, y las bajas marcadas. */
function Timeline({
  replay,
  index,
  onGoTo,
}: {
  replay: Replay;
  index: number;
  onGoTo: (index: number) => void;
}) {
  const t = useT();
  const last = replay.steps.length - 1;
  const turns = useMemo(() => {
    const found: { turn: number; side: number | null; steps: number }[] = [];
    for (const step of replay.steps) {
      const current = found.at(-1);
      if (current?.turn === step.turn) current.steps += 1;
      else found.push({ turn: step.turn, side: step.turnSide, steps: 1 });
    }
    return found;
  }, [replay]);
  return (
    <div className="replay-timeline">
      <div className="replay-turns" aria-hidden="true">
        {turns.map(({ turn, side, steps }) => (
          <span key={turn} className={`side-${side ?? 'none'}`} style={{ flexGrow: steps }}>
            {turn || ''}
          </span>
        ))}
        {replay.steps.map(
          (step, i) =>
            step.kind === 'knockout' && (
              <i
                key={i}
                className={`side-${step.side}`}
                style={{ left: `${((i + 0.5) / replay.steps.length) * 100}%` }}
              />
            ),
        )}
      </div>
      <input
        type="range"
        min={0}
        max={last}
        value={index}
        aria-label={t.replay.timeline}
        aria-valuetext={t.replay.position(index + 1, last + 1)}
        onChange={(event) => onGoTo(Number(event.target.value))}
      />
    </div>
  );
}
