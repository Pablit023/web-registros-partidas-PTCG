import { basicEnergyLogName, logNameOf, normalizeCardNumber } from '@pokehub/domain/cardNames';
import type { Catalog } from '@pokehub/domain/catalog';
import { deckNeeds } from '@pokehub/domain/collection';
import type { Deck, DeckCard } from '@pokehub/domain/types';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { loadSetIds, useCatalog } from '../../data/catalog';
import { useOwned, useWants } from '../../data/hooks';
import { wantCards } from '../../data/store';
import { useAsync } from '../../data/useAsync';
import { useT } from '../../i18n';

/** Qué cartas de un mazo te faltan en papel, según tu colección. */
export function DeckNeeds({ deck }: { deck: Deck }) {
  const catalog = useCatalog();
  const codes = [...new Set(deck.cards.map((card) => card.set).filter(Boolean))].sort().join(',');
  const setIds = useAsync(loadSetIds, codes);
  // Sin TCGdex no se puede emparejar el mazo con la colección, y el mazo se ve igual.
  if (!catalog.data || !setIds.data) return null;
  return <Needs deck={deck} catalog={catalog.data} setIds={setIds.data} />;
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

function Needs({
  deck,
  catalog,
  setIds,
}: {
  deck: Deck;
  catalog: Catalog;
  setIds: Map<string, string>;
}) {
  const t = useT();
  const owned = useOwned();

  const needs = useMemo(() => {
    // La misma carta puede ser "7" en el mazo y "007" en el catálogo.
    const idByNumber = new Map(
      catalog.cards.map((card) => [`${card.setId}|${normalizeCardNumber(card.localId)}`, card.id]),
    );
    const cardIdOf = (card: DeckCard) =>
      idByNumber.get(`${setIds.get(card.set)}|${normalizeCardNumber(card.number)}`) ?? null;
    const ownedCards = [...owned].map(([cardId, quantity]) => {
      const card = catalog.get(cardId);
      return { cardId, quantity, names: card ? [card.name, card.englishName] : [] };
    });
    return deckNeeds(
      deck.cards,
      ownedCards,
      cardIdOf,
      (card) => basicEnergyLogName(card.name) !== null,
    ).map((need) => ({ ...need, cardId: cardIdOf(need.card) }));
  }, [deck, catalog, setIds, owned]);

  const missing = needs.filter((need) => need.owned < need.needed);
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
