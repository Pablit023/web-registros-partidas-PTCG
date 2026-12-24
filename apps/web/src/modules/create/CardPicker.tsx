import type { Catalog, CatalogCard } from '@pokehub/domain/catalog';
import { addPicks, countCopies, MAX_PICKS, type Pick } from '@pokehub/domain/picks';
import type { Deck } from '@pokehub/domain/types';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { CardBrowser, type CardQuery, EMPTY_QUERY } from '../../components/CardBrowser';
import { CatalogTile } from '../../components/CatalogTile';
import { Segmented } from '../../components/Segmented';
import { Empty } from '../../components/ui';
import { useCatalog } from '../../data/catalog';
import { missingCards, pickOf, useDeckMatcher } from '../../data/deckCatalog';
import { useDecks, useOwned, useWants } from '../../data/hooks';
import { useT } from '../../i18n';

const SOURCES = ['search', 'deck', 'collection', 'wants'] as const;
type Source = (typeof SOURCES)[number];

export type ChangePicks = (change: (picks: Pick[]) => Pick[]) => void;

const pickCard = (card: CatalogCard, catalog: Catalog, quantity = 1): Pick => ({
  id: card.id,
  name: card.name,
  detail: `${catalog.setNameOf(card)} · ${card.localId}`,
  image: card.image,
  quantity,
});

/** Elegir cartas de la búsqueda, de un mazo, de la colección o de los wants. */
export function CardPicker({ picks, onChange }: { picks: Pick[]; onChange: ChangePicks }) {
  const t = useT();
  const [params] = useSearchParams();
  const [source, setSource] = useState<Source>(params.has('mazo') ? 'deck' : 'search');
  const [query, setQuery] = useState<CardQuery>(EMPTY_QUERY);
  const owned = useOwned();
  const wants = useWants();
  const catalog = useCatalog().data;
  const wanted = useMemo(() => new Set(wants?.map((want) => want.id)), [wants]);
  const ownedIds = useMemo(() => new Set(owned.keys()), [owned]);
  const only = source === 'collection' ? ownedIds : source === 'wants' ? wanted : null;
  const add = (added: Pick[]) => onChange((before) => addPicks(before, added));
  const chosen = new Map(picks.map((pick) => [pick.id, pick.quantity]));

  function addWants() {
    if (!catalog) return;
    add(
      (wants ?? []).flatMap(({ id, quantity }) => {
        const card = catalog.get(id);
        return card ? [pickCard(card, catalog, quantity)] : [];
      }),
    );
  }

  return (
    <section className="card picker">
      <h2>{t.create.choose}</h2>
      <Segmented
        label={t.create.from}
        options={SOURCES.map((value) => ({ value, label: t.create.sources[value] }))}
        value={source}
        onChange={(value) => {
          setSource(value);
          setQuery(EMPTY_QUERY);
        }}
      />
      {picks.length >= MAX_PICKS && <p className="muted">{t.create.full(MAX_PICKS)}</p>}
      {source === 'deck' ? (
        <DeckSource initial={params.get('mazo')} onAdd={add} />
      ) : only?.size === 0 ? (
        <Empty>{source === 'wants' ? t.wants.empty : t.collection.empty}</Empty>
      ) : (
        <>
          {source === 'wants' && (
            <p>
              <button disabled={!catalog} onClick={addWants}>
                {t.create.addAll}
              </button>
            </p>
          )}
          <div className="picker-results">
            <CardBrowser
              query={query}
              onQuery={setQuery}
              only={only}
              renderCard={(card, cards) => (
                <button
                  key={card.id}
                  className="catalog-tile pick-tile"
                  aria-label={t.create.add(card.name, `${cards.setNameOf(card)} ${card.localId}`)}
                  onClick={() => add([pickCard(card, cards)])}
                >
                  <CatalogTile card={card} setName={cards.setNameOf(card)} />
                  {chosen.has(card.id) && (
                    <span className="pick-count">×{chosen.get(card.id)}</span>
                  )}
                </button>
              )}
            />
          </div>
        </>
      )}
    </section>
  );
}

function DeckSource({
  initial,
  onAdd,
}: {
  initial: string | null;
  onAdd: (picks: Pick[]) => void;
}) {
  const t = useT();
  const decks = useDecks();
  const [chosen, setChosen] = useState(initial);
  if (!decks) return null;
  if (decks.length === 0) return <Empty>{t.decks.empty}</Empty>;
  const deck =
    decks.find((d) => d.id === chosen) ?? decks.find((d) => d.isCurrent) ?? (decks[0] as Deck);
  return (
    <div className="filters">
      <select
        value={deck.id}
        onChange={(e) => setChosen(e.target.value)}
        aria-label={t.create.sources.deck}
      >
        {decks.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </select>
      <DeckButtons deck={deck} onAdd={onAdd} />
    </div>
  );
}

function DeckButtons({ deck, onAdd }: { deck: Deck; onAdd: (picks: Pick[]) => void }) {
  const t = useT();
  const matcher = useDeckMatcher(deck.cards);
  const owned = useOwned();
  if (!matcher) {
    return (
      <span className="muted" role="status">
        {t.cards.loadingCatalog}
      </span>
    );
  }
  const all = deck.cards.map((card) => pickOf(card, card.count, matcher));
  const missing = missingCards(deck, matcher, owned).map((need) =>
    pickOf(need.card, need.needed - need.owned, matcher),
  );
  return (
    <>
      <button className="primary" onClick={() => onAdd(all)}>
        {t.create.addDeck(countCopies(all))}
      </button>
      {owned.size > 0 && missing.length > 0 && (
        <button onClick={() => onAdd(missing)}>{t.create.addMissing(countCopies(missing))}</button>
      )}
    </>
  );
}
