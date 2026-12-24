import { logNameOf } from '@pokehub/domain/cardNames';
import type { Deck } from '@pokehub/domain/types';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { type DeckMatcher, missingCards, useDeckMatcher } from '../../data/deckCatalog';
import { useOwned, useWants } from '../../data/hooks';
import { wantCards } from '../../data/store';
import { useT } from '../../i18n';

/** Qué cartas de un mazo te faltan en papel, según tu colección. */
export function DeckNeeds({ deck }: { deck: Deck }) {
  const matcher = useDeckMatcher(deck.cards);
  // Sin TCGdex no se puede emparejar el mazo con la colección, y el mazo se ve igual.
  return matcher && <Needs deck={deck} matcher={matcher} />;
}

/** Apunta en los wants todas las que faltan. */
function WantMissing({
  missing,
}: {
  missing: { cardId: string | null; needed: number; owned: number }[];
}) {
  const t = useT();
  const wants = useWants();
  const cards = missing.flatMap(({ cardId, needed, owned }) =>
    cardId ? [{ id: cardId, quantity: needed - owned }] : [],
  );
  if (!wants || cards.length === 0) return null;
  const wanted = new Map(wants.map((want) => [want.id, want.quantity]));
  if (cards.every(({ id, quantity }) => (wanted.get(id) ?? 0) >= quantity)) {
    return (
      <p className="ok" role="status">
        {t.wants.allWanted} <Link to="/wants">{t.nav.wants}</Link>
      </p>
    );
  }
  return (
    <p>
      <button onClick={() => void wantCards(cards)}>{t.wants.addMissing}</button>
    </p>
  );
}

function Needs({ deck, matcher }: { deck: Deck; matcher: DeckMatcher }) {
  const t = useT();
  const owned = useOwned();
  const missing = useMemo(() => missingCards(deck, matcher, owned), [deck, matcher, owned]);
  const total = missing.reduce((sum, need) => sum + need.needed - need.owned, 0);
  return (
    <section className="deck-needs">
      <h3>{t.collection.missing}</h3>
      {total === 0 ? (
        <p className="ok">{t.collection.complete}</p>
      ) : (
        <>
          <p className="muted">{t.collection.missingHelp(total)}</p>
          <WantMissing missing={missing} />
          <ul className="shared-cards">
            {missing.map(({ card, cardId, needed, owned: have, similar }) => {
              const name = logNameOf(card);
              return (
                <li key={`${card.set}|${card.number}|${card.name}`}>
                  {needed - have}{' '}
                  {cardId ? <Link to={`/cartas/${encodeURIComponent(cardId)}`}>{name}</Link> : name}{' '}
                  <span className="muted">
                    {card.set} {card.number}
                    {similar > 0 && ` · ${t.collection.similar(similar)}`}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
