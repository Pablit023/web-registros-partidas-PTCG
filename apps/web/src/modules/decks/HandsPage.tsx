import { logNameOf } from '@pokehub/domain/cardNames';
import { canStart, type HandCard, MIN_DECK } from '@pokehub/domain/hands';
import type { Deck } from '@pokehub/domain/types';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Empty, PageHeader } from '../../components/ui';
import { loadBasics } from '../../data/catalog';
import { useDeckMatching } from '../../data/deckCatalog';
import { useDecks } from '../../data/hooks';
import { useAsync } from '../../data/useAsync';
import { useT } from '../../i18n';
import { HandTrainer } from './HandTrainer';
import { type TrainerCard, trainerCards } from './trainerCards';

/** Repartir manos iniciales de un mazo y ver con qué frecuencia sale lo que se busca. */
export function HandsPage() {
  const t = useT();
  const decks = useDecks();
  const [params, setParams] = useSearchParams();
  if (!decks) return null;
  const wanted = params.get('mazo');
  const deck =
    decks.find((one) => one.id === wanted) ?? decks.find((one) => one.isCurrent) ?? decks[0];
  return (
    <>
      <PageHeader title={t.nav.hands}>
        {deck && (
          <select
            value={deck.id}
            onChange={(e) => setParams({ mazo: e.target.value }, { replace: true })}
            aria-label={t.hands.deck}
          >
            {decks.map((one) => (
              <option key={one.id} value={one.id}>
                {one.name}
              </option>
            ))}
          </select>
        )}
      </PageHeader>
      {deck ? (
        <DeckHands key={deck.id} deck={deck} />
      ) : (
        <Empty>
          {t.decks.empty} <Link to="/mazos">{t.nav.decks}</Link>
        </Empty>
      )}
    </>
  );
}

function DeckHands({ deck }: { deck: Deck }) {
  const t = useT();
  const cards = useMemo(() => trainerCards(deck.cards), [deck.cards]);
  const { matcher, failed } = useDeckMatching(deck.cards);
  const basics = useAsync(loadBasics);
  // Lo que se corrija a mano manda sobre lo que diga TCGdex.
  const [marked, setMarked] = useState<Record<string, boolean>>({});
  const pokemon = cards.filter(({ card }) => card.category === 'pokemon');
  const offline = failed || basics.failed;

  const known = useMemo(() => {
    const found = new Map<string, boolean>();
    if (!matcher || !basics.data) return found;
    for (const { key, card } of cards) {
      const id = card.category === 'pokemon' ? matcher.cardIdOf(card) : null;
      if (id !== null) found.set(key, basics.data.has(id));
    }
    return found;
  }, [cards, matcher, basics.data]);
  const isBasic = (key: string) => marked[key] ?? known.get(key) ?? false;

  if (!offline && (!matcher || !basics.data)) {
    return (
      <p className="muted" role="status">
        {t.hands.loading}
      </p>
    );
  }
  const total = cards.reduce((sum, { count }) => sum + count, 0);
  if (total < MIN_DECK) return <Empty>{t.hands.tooSmall(total)}</Empty>;

  const unknown = pokemon.filter(({ key }) => !known.has(key));
  const hand: (TrainerCard & HandCard)[] = cards.map((one) => ({
    ...one,
    isBasic: isBasic(one.key),
  }));
  const ready = canStart(hand);
  const basicsEditor = (
    <details className="card collapsible" open={unknown.length > 0 || !ready || undefined}>
      <summary>
        <h2>{t.hands.whichBasics}</h2>
      </summary>
      {unknown.length > 0 && (
        <p className="warning">
          {t.hands.unknownBasics(unknown.map(({ card }) => logNameOf(card)).join(', '))}
        </p>
      )}
      {pokemon.map(({ key, card, count }) => (
        <label key={key} className="check">
          <input
            type="checkbox"
            checked={isBasic(key)}
            onChange={(e) => setMarked({ ...marked, [key]: e.target.checked })}
          />
          <span>
            {count} {logNameOf(card)}{' '}
            <span className="muted">
              {card.set} {card.number}
            </span>
          </span>
        </label>
      ))}
    </details>
  );
  return (
    <>
      {total !== 60 && <p className="muted">{t.hands.notSixty(total)}</p>}
      {ready ? (
        <HandTrainer deckId={deck.id} cards={hand}>
          {basicsEditor}
        </HandTrainer>
      ) : (
        <>
          <Empty>{t.hands.noBasics}</Empty>
          {basicsEditor}
        </>
      )}
    </>
  );
}
