import type { PokemonInPlay, Replay, ReplaySide, ReplayStep, Side } from '@pokehub/domain/replay';
import { PRIZE_COUNT } from '@pokehub/domain/prizes';
import { type ReactNode, useState } from 'react';
import { CardImage } from '../../components/CardImage';
import { useT } from '../../i18n';
import { CardsDialog } from './CardsDialog';
import { STEP_ICONS } from './stepIcons';
import type { ImageOfName } from './useNameImages';

const ENERGY_ICONS: Record<string, string> = {
  Planta: '🌿',
  Fuego: '🔥',
  Agua: '💧',
  Rayo: '⚡',
  Psíquica: '👁️',
  Lucha: '👊',
  Oscura: '🌙',
  Metálica: '⚙️',
};

/** El dibujo de una carta unida: el tipo de la Energía básica, otra Energía o una Herramienta. */
function attachedIcon(card: string): string {
  const type = /^Energía (\S+) Básica$/.exec(card)?.[1];
  if (type) return ENERGY_ICONS[type] ?? '✨';
  return card.startsWith('Energía') ? '✨' : '🔧';
}

export interface Viewing {
  title: string;
  cards: string[];
}

interface Props {
  replay: Replay;
  index: number;
  /** Si va sola: entonces no se lee en voz alta cada jugada. */
  isPlaying: boolean;
  textOf: (text: string) => string;
  /** Cómo se enseña cada jugador. */
  names: [string, string];
  /** Las fotos de cada lado: las del tuyo pueden salir de tu mazo. */
  images: [ImageOfName, ImageOfName];
}

/** El tablero tal como queda tras una jugada: el rival arriba y el dueño del log abajo. */
export function ReplayBoard({ replay, index, isPlaying, textOf, names, images }: Props) {
  const t = useT();
  const [viewing, setViewing] = useState<(Viewing & { side: Side }) | null>(null);
  const step = replay.steps[index];
  if (!step) return null;
  const { sides, stadium } = step.board;

  const pokemon = (side: Side, card: PokemonInPlay | null, place: string) =>
    card ? (
      <Pokemon
        key={card.id}
        pokemon={card}
        image={images[side](card.name)}
        isActor={step.actor === card.id}
        damage={step.targets.find((target) => target.id === card.id)?.damage}
        isTarget={step.targets.some((target) => target.id === card.id)}
        onOpen={() =>
          setViewing({
            side,
            title: card.name,
            cards: [card.name, ...[...card.stages].reverse(), ...card.attached],
          })
        }
      />
    ) : (
      <div key={place} className="replay-slot" aria-hidden="true" />
    );

  const bench = (side: Side) => (
    <div className="replay-bench" role="group" aria-label={`${t.replay.bench}: ${names[side]}`}>
      {sides[side].bench.map((card) => pokemon(side, card, ''))}
      {Array.from({ length: Math.max(0, 5 - sides[side].bench.length) }, (_, i) =>
        pokemon(side, null, `hueco-${i}`),
      )}
    </div>
  );

  const info = (side: Side) => (
    <SideInfo
      name={names[side]}
      state={sides[side]}
      isPlaying={step.turnSide === side}
      onDiscard={() =>
        setViewing({
          side,
          title: `${t.replay.discard}: ${names[side]}`,
          cards: [...sides[side].discard].reverse(),
        })
      }
    />
  );

  // La carta que se juega se ve grande al lado; un Pokémon ya se ve en el tablero.
  const played =
    step.card && ['play', 'attach', 'effect', 'stadium'].includes(step.kind) ? step.card : null;

  return (
    <section className="replay-board" aria-label={t.replay.board}>
      <div className="replay-side rival">
        {info(1)}
        {bench(1)}
      </div>
      <div className="replay-middle">
        <div className="replay-aside">
          {stadium && (
            <>
              <button
                className="replay-card"
                title={stadium.name}
                onClick={() =>
                  setViewing({ side: stadium.side, title: stadium.name, cards: [stadium.name] })
                }
              >
                <Photo name={stadium.name} src={images[stadium.side](stadium.name)} />
              </button>
              <span className="muted">{t.replay.stadium}</span>
            </>
          )}
        </div>
        <div className="replay-actives">
          {pokemon(1, sides[1].active, 'activo')}
          {pokemon(0, sides[0].active, 'activo')}
        </div>
        <Caption step={step} textOf={textOf} isPlaying={isPlaying}>
          {played && step.side !== null && (
            <button
              key={index}
              className="replay-card played"
              title={played}
              onClick={() => setViewing({ side: step.side ?? 0, title: played, cards: [played] })}
            >
              <Photo name={played} src={images[step.side](played)} />
            </button>
          )}
        </Caption>
      </div>
      <div className="replay-side">
        {bench(0)}
        {info(0)}
        <Hand cards={sides[0].hand} imageOf={images[0]} />
      </div>
      {viewing && (
        <CardsDialog
          title={viewing.title}
          cards={viewing.cards}
          imageOf={images[viewing.side]}
          onClose={() => setViewing(null)}
        />
      )}
    </section>
  );
}

/** Lo que pasa en la jugada, con la carta que se juega. */
function Caption({
  step,
  textOf,
  isPlaying,
  children,
}: {
  step: ReplayStep;
  textOf: (text: string) => string;
  isPlaying: boolean;
  children: ReactNode;
}) {
  return (
    <div className={step.side === 1 ? 'replay-caption rival' : 'replay-caption'}>
      <div aria-live={isPlaying ? 'off' : 'polite'}>
        <strong>
          <span aria-hidden="true">{STEP_ICONS[step.kind]}</span> {textOf(step.text)}
        </strong>
        {step.details.length > 0 && (
          <ul>
            {step.details.map((detail, i) => (
              <li key={i}>{textOf(detail)}</li>
            ))}
          </ul>
        )}
      </div>
      {children}
    </div>
  );
}

/** La foto o, si no la hay, el nombre en su hueco. */
function Photo({ name, src }: { name: string; src: string | undefined }) {
  return (
    <>
      <span className="replay-card-name">{name}</span>
      {src && <CardImage src={src} className="replay-photo" />}
    </>
  );
}

function Pokemon({
  pokemon,
  image,
  isActor,
  isTarget,
  damage = 0,
  onOpen,
}: {
  pokemon: PokemonInPlay;
  image: string | undefined;
  isActor: boolean;
  isTarget: boolean;
  /** Lo que le pasa en esta jugada: daño si es positivo y curación si es negativo. */
  damage?: number;
  onOpen: () => void;
}) {
  const t = useT();
  const { name, attached, condition, knockedOut } = pokemon;
  // Las iguales, juntas: «🔥2».
  const counts = new Map<string, number>();
  for (const card of attached) counts.set(card, (counts.get(card) ?? 0) + 1);
  const label = [
    name,
    pokemon.damage > 0 && t.replay.damage(pokemon.damage),
    ...[...counts].map(([card, n]) => (n > 1 ? `${card} ×${n}` : card)),
    condition,
    knockedOut && t.replay.knockedOut,
  ].filter(Boolean);
  const classes = [
    'replay-card',
    'pokemon',
    isActor && 'actor',
    isTarget && 'target',
    knockedOut && 'knocked-out',
  ].filter(Boolean);
  return (
    <button
      className={classes.join(' ')}
      title={label.join('\n')}
      aria-label={label.join(', ')}
      onClick={onOpen}
    >
      <Photo name={name} src={image} />
      {pokemon.damage > 0 && <span className="replay-damage">{pokemon.damage}</span>}
      {condition && <span className="replay-condition">{condition}</span>}
      {counts.size > 0 && (
        <span className="replay-attached">
          {[...counts].map(([card, n]) => (
            <span key={card}>
              {attachedIcon(card)}
              {n > 1 && <b>{n}</b>}
            </span>
          ))}
        </span>
      )}
      {damage !== 0 && !knockedOut && (
        <span className={damage > 0 ? 'replay-hit' : 'replay-hit heal'}>
          {damage > 0 ? `−${damage}` : `+${-damage}`}
        </span>
      )}
      {knockedOut && <span className="replay-ko">KO</span>}
    </button>
  );
}

function SideInfo({
  name,
  state,
  isPlaying,
  onDiscard,
}: {
  name: string;
  state: ReplaySide;
  isPlaying: boolean;
  onDiscard: () => void;
}) {
  const t = useT();
  const { prizes, hand, discard } = state;
  return (
    <div className={isPlaying ? 'replay-info playing' : 'replay-info'}>
      <strong>{name}</strong>
      <span className="replay-prizes" role="img" aria-label={t.replay.prizesLeft(prizes)}>
        <span className="muted">{t.replay.prizes}</span>
        {Array.from({ length: PRIZE_COUNT }, (_, i) => (
          <i key={i} className={i < prizes ? undefined : 'taken'} />
        ))}
      </span>
      <span className="muted">{t.replay.handCount(hand.length)}</span>
      <button className="link" disabled={discard.length === 0} onClick={onDiscard}>
        {t.replay.discardCount(discard.length)}
      </button>
    </div>
  );
}

function Hand({ cards, imageOf }: { cards: (string | null)[]; imageOf: ImageOfName }) {
  const t = useT();
  return (
    <ul className="replay-hand" aria-label={t.replay.hand}>
      {cards.map((card, i) => (
        <li
          key={i}
          className={card === null ? 'unknown' : undefined}
          title={card ?? t.replay.unknown}
        >
          {card === null ? '?' : <Photo name={card} src={imageOf(card)} />}
        </li>
      ))}
    </ul>
  );
}
