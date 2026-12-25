import { logNameOf } from '@pokehub/domain/cardNames';
import {
  type DealtHand,
  dealHand,
  goalOdds,
  type HandCard,
  type HandGoal,
  meetsGoals,
  mulliganOdds,
} from '@pokehub/domain/hands';
import { type ReactNode, useMemo, useState } from 'react';
import { CardImage } from '../../components/CardImage';
import { Tile } from '../../components/ui';
import { imageOf, useCardImages } from '../../data/cardImages';
import { getLocale, useT } from '../../i18n';
import type { TrainerCard } from './trainerCards';
import { useGoals } from './useGoals';

type Card = TrainerCard & HandCard;

const DRAWS = [1, 2, 3, 5];
const CATEGORIES = ['pokemon', 'trainer', 'energy'] as const;
/** Cuántas manos se recuerdan para contar en cuántas ha salido. */
const MAX_HANDS = 1000;

const percent = (value: number) =>
  value.toLocaleString(getLocale(), { style: 'percent', maximumFractionDigits: 1 });

/** Las manos que se reparten, lo que se busca y sus porcentajes. `children` va al final del lateral. */
export function HandTrainer({
  deckId,
  cards,
  children,
}: {
  deckId: string;
  cards: Card[];
  children: ReactNode;
}) {
  const t = useT();
  const images = useCardImages(cards.map(({ card }) => card));
  const [goals, setGoals] = useGoals(
    deckId,
    cards.map((card) => card.key),
  );
  const [active, setActive] = useState(0);
  const [dealt, setDealt] = useState<DealtHand>(() => dealHand(cards));
  const [drawn, setDrawn] = useState(0);
  const [hands, setHands] = useState<string[][]>(() => [dealt.hand]);

  const byKey = new Map(cards.map((card) => [card.key, card]));
  const wanted = goals.filter((goal) => goal.keys.length > 0);
  const cardsNow = [...dealt.hand, ...dealt.deck.slice(0, drawn)];
  const current = Math.min(active, goals.length - 1);

  function newHand() {
    const next = dealHand(cards);
    setDealt(next);
    setDrawn(0);
    setHands((before) => [...before, next.hand].slice(-MAX_HANDS));
  }

  /** Pone la carta en la condición elegida, o la quita. Solo puede estar en una. */
  function toggle(key: string) {
    setGoals(
      goals.map((goal, index) => {
        const has = goal.keys.includes(key);
        const keys = goal.keys.filter((one) => one !== key);
        if (index === current && !has) keys.push(key);
        return withLimit({ ...goal, keys });
      }),
    );
  }

  const copiesOf = (keys: string[]) =>
    keys.reduce((sum, key) => sum + (byKey.get(key)?.count ?? 0), 0);
  const withLimit = (goal: HandGoal): HandGoal => ({
    ...goal,
    min: Math.max(1, Math.min(goal.min, copiesOf(goal.keys) || 1)),
  });

  const photos = (keys: string[]) =>
    keys.map((key, index) => {
      const card = byKey.get(key)?.card;
      if (!card) return null;
      const goal = goals.findIndex((one) => one.keys.includes(key));
      return (
        <li key={index} className={goal >= 0 ? 'wanted' : undefined} title={logNameOf(card)}>
          <CardImage src={imageOf(images, card)} category={card.category} />
          <span className="card-name">{logNameOf(card)}</span>
        </li>
      );
    });

  const found = meetsGoals(cardsNow, wanted);
  return (
    <div className="split">
      <div>
        <section className="card">
          <div className="card-title-row">
            <h2>{t.hands.hand}</h2>
            <div className="row-actions">
              <button
                disabled={drawn >= dealt.deck.length}
                onClick={() => setDrawn(drawn + 1)}
                title={t.hands.left(dealt.deck.length - drawn)}
              >
                {t.hands.draw}
              </button>
              <button className="primary" onClick={newHand}>
                {t.hands.newHand}
              </button>
            </div>
          </div>
          <ul className="hand-cards">{photos(dealt.hand)}</ul>
          <div className="hand-status" role="status">
            {wanted.length > 0 && (
              <p className={found ? 'ok' : 'warning'}>
                {found ? `✓ ${t.hands.found}` : `✗ ${t.hands.notFound}`}
              </p>
            )}
            {dealt.mulligans > 0 && <p className="muted">{t.hands.mulligans(dealt.mulligans)}</p>}
          </div>
          {drawn > 0 && (
            <>
              <h3>{t.hands.drawn}</h3>
              <ul className="hand-cards">{photos(dealt.deck.slice(0, drawn))}</ul>
            </>
          )}
          {/* Con cada mano se vuelven a tapar. */}
          <details key={hands.length === MAX_HANDS ? dealt.hand.join() : hands.length}>
            <summary>{t.hands.prizes}</summary>
            <ul className="hand-cards">{photos(dealt.prizes)}</ul>
          </details>
        </section>
        <section className="card">
          <h2>{t.hands.yourDeck}</h2>
          <p className="muted">
            {t.hands.chooseHelp} {t.hands.tileHelp}
          </p>
          <DeckTiles
            cards={cards}
            goals={goals}
            imageOfCard={(card) => imageOf(images, card.card)}
            onToggle={toggle}
          />
        </section>
      </div>
      <div className="split-end">
        <section className="card">
          <h2>{t.hands.looking}</h2>
          {goals.map((goal, index) => (
            <GoalEditor
              key={index}
              number={index + 1}
              goal={goal}
              max={copiesOf(goal.keys)}
              nameOf={(key) => logNameOf(byKey.get(key)?.card ?? { name: key })}
              isActive={goals.length > 1 && index === current}
              canRemove={goals.length > 1}
              onActivate={() => setActive(index)}
              onChange={(next) =>
                setGoals(goals.map((one, i) => (i === index ? withLimit(next) : one)))
              }
              onRemove={() => {
                setGoals(goals.filter((_, i) => i !== index));
                setActive(Math.max(0, index - 1));
              }}
            />
          ))}
          {goals.every((goal) => goal.keys.length > 0) && (
            <button
              onClick={() => {
                setGoals([...goals, { keys: [], min: 1 }]);
                setActive(goals.length);
              }}
            >
              + {t.hands.addGoal}
            </button>
          )}
          {wanted.length > 0 && <Odds cards={cards} goals={wanted} hands={hands} />}
        </section>
        <div className="tiles">
          <Tile label={t.hands.mulliganOdds} value={percent(mulliganOdds(cards))} />
          <Tile
            label={t.hands.basicsCount}
            value={copiesOf(cards.filter((card) => card.isBasic).map((card) => card.key))}
          />
        </div>
        {children}
      </div>
    </div>
  );
}

function GoalEditor({
  number,
  goal,
  max,
  nameOf,
  isActive,
  canRemove,
  onActivate,
  onChange,
  onRemove,
}: {
  number: number;
  goal: HandGoal;
  max: number;
  nameOf: (key: string) => string;
  isActive: boolean;
  canRemove: boolean;
  onActivate: () => void;
  onChange: (goal: HandGoal) => void;
  onRemove: () => void;
}) {
  const t = useT();
  return (
    <div className={isActive ? 'hand-goal active' : 'hand-goal'} onClick={onActivate}>
      {canRemove && (
        <div className="card-title-row">
          <button className="link" aria-pressed={isActive}>
            {t.hands.goal(number)}
          </button>
          <button
            aria-label={t.hands.removeGoal(number)}
            onClick={(event) => {
              event.stopPropagation();
              onRemove();
            }}
          >
            ×
          </button>
        </div>
      )}
      {goal.keys.length === 0 ? (
        <p className="muted">{t.hands.chooseHelp}</p>
      ) : (
        <>
          <p className="hand-min">
            {t.hands.atLeast}
            <span className="stepper">
              <button
                aria-label={`${t.hands.atLeast} ${goal.min - 1}`}
                disabled={goal.min <= 1}
                onClick={() => onChange({ ...goal, min: goal.min - 1 })}
              >
                −
              </button>
              <span role="status">{goal.min}</span>
              <button
                aria-label={`${t.hands.atLeast} ${goal.min + 1}`}
                disabled={goal.min >= max}
                onClick={() => onChange({ ...goal, min: goal.min + 1 })}
              >
                +
              </button>
            </span>
            {t.hands.of}
          </p>
          <p className="chips">
            {goal.keys.map((key) => (
              <button
                key={key}
                className="chip"
                aria-label={t.hands.removeCard(nameOf(key))}
                onClick={() => onChange({ ...goal, keys: goal.keys.filter((one) => one !== key) })}
              >
                {nameOf(key)} ×
              </button>
            ))}
          </p>
        </>
      )}
    </div>
  );
}

/** El porcentaje de siempre, el de robando más cartas y el de las manos que se han repartido. */
function Odds({ cards, goals, hands }: { cards: Card[]; goals: HandGoal[]; hands: string[][] }) {
  const t = useT();
  const good = hands.filter((hand) => meetsGoals(hand, goals)).length;
  return (
    <div className="hand-odds">
      <p>
        <strong className="big-value">{percent(goalOdds(cards, goals))}</strong>{' '}
        {t.hands.inHand.toLowerCase()}
      </p>
      <table className="table">
        <tbody>
          {DRAWS.map((draws) => (
            <tr key={draws}>
              <th scope="row">{t.hands.afterDraws(draws)}</th>
              <td>{percent(goalOdds(cards, goals, draws))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        {t.hands.yourHands(good, hands.length)} ({percent(good / hands.length)})
      </p>
      <p className="muted">{t.hands.oddsHelp}</p>
    </div>
  );
}

function DeckTiles({
  cards,
  goals,
  imageOfCard,
  onToggle,
}: {
  cards: Card[];
  goals: HandGoal[];
  imageOfCard: (card: Card) => string | undefined;
  onToggle: (key: string) => void;
}) {
  const t = useT();
  const odds = useMemo(
    () => new Map(cards.map(({ key }) => [key, goalOdds(cards, [{ keys: [key], min: 1 }])])),
    [cards],
  );
  return (
    <div className="card-groups">
      {CATEGORIES.map((category) => {
        const group = cards.filter(({ card }) => card.category === category);
        if (group.length === 0) return null;
        return (
          <div key={category}>
            <h3>{t.categories[category]}</h3>
            <div className="card-grid">
              {group.map((one) => {
                const goal = goals.findIndex(({ keys }) => keys.includes(one.key));
                return (
                  <button
                    key={one.key}
                    className={`card-tile cat-${category}${goal >= 0 ? ' chosen' : ''}`}
                    aria-pressed={goal >= 0}
                    onClick={() => onToggle(one.key)}
                  >
                    <CardImage src={imageOfCard(one)} category={category} />
                    <span className="card-count">×{one.count}</span>
                    {goal >= 0 && goals.length > 1 && <span className="goal-mark">{goal + 1}</span>}
                    <span className="card-name">{logNameOf(one.card)}</span>
                    <span className="muted">{percent(odds.get(one.key) ?? 0)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
