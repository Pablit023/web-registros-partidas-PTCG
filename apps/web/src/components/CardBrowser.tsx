import {
  CARD_KINDS,
  type CardKind,
  type Catalog,
  type CatalogCard,
  isCardKind,
} from '@pokehub/domain/catalog';
import { type ReactNode, useDeferredValue, useMemo } from 'react';
import { loadKind, loadRarities, loadRarity, useCatalog } from '../data/catalog';
import { useAsync } from '../data/useAsync';
import { type Language, useLanguage, useT } from '../i18n';
import { Empty } from './ui';

const PAGE_SIZE = 60;

export interface CardQuery {
  text: string;
  setId: string;
  kind: string;
  rarity: string;
  /** La primera es la 1. */
  page: number;
}

export const EMPTY_QUERY: CardQuery = { text: '', setId: '', kind: '', rarity: '', page: 1 };

const noFilter = Promise.resolve(null);
const kindIds = (kind: string) => (isCardKind(kind) ? loadKind(kind) : noFilter);
const rarityIds = (language: string, rarity: string) =>
  rarity ? loadRarity(language as Language, rarity) : noFilter;

const isEmptyQuery = ({ text, setId, kind, rarity }: CardQuery) =>
  !text.trim() && !setId && !kind && !rarity;

/** El buscador de cartas, con sus filtros y sus páginas. `renderCard` pinta cada resultado. */
export function CardBrowser({
  query,
  onQuery,
  only = null,
  renderCard,
  renderStart,
}: {
  query: CardQuery;
  onQuery: (query: CardQuery) => void;
  /** Buscar solo entre estas cartas (sus ids). */
  only?: ReadonlySet<string> | null;
  renderCard: (card: CatalogCard, catalog: Catalog) => ReactNode;
  /** Lo que sale mientras no se busca nada. Si no está, salen todas las cartas. */
  renderStart?: (catalog: Catalog) => ReactNode;
}) {
  const t = useT();
  const catalog = useCatalog();
  if (catalog.failed) return <TcgdexFailed onRetry={catalog.retry} />;
  if (!catalog.data) {
    return (
      <p className="muted" role="status">
        {t.cards.loadingCatalog}
      </p>
    );
  }
  return (
    <Results
      catalog={catalog.data}
      query={query}
      onQuery={onQuery}
      only={only}
      renderCard={renderCard}
      renderStart={renderStart}
    />
  );
}

export function TcgdexFailed({ onRetry }: { onRetry: () => void }) {
  const t = useT();
  return (
    <section className="card" role="alert">
      <p>{t.cards.unreachable}</p>
      <button onClick={onRetry}>{t.common.retry}</button>
    </section>
  );
}

function Results({
  catalog,
  query,
  onQuery,
  only,
  renderCard,
  renderStart,
}: {
  catalog: Catalog;
  query: CardQuery;
  onQuery: (query: CardQuery) => void;
  only: ReadonlySet<string> | null;
  renderCard: (card: CatalogCard, catalog: Catalog) => ReactNode;
  renderStart?: (catalog: Catalog) => ReactNode;
}) {
  const t = useT();
  const language = useLanguage();
  const rarities = useAsync(loadRarities, language);
  const ofKind = useAsync(kindIds, query.kind);
  const ofRarity = useAsync(rarityIds, language, query.rarity);
  // Escribir va por delante de los resultados, para que no se note en equipos lentos.
  const text = useDeferredValue(query.text);
  const loading = ofKind.data === undefined || ofRarity.data === undefined;

  const found = useMemo(() => {
    if (ofKind.data === undefined || ofRarity.data === undefined) return [];
    const all = [only, ofKind.data, ofRarity.data].filter((ids) => ids !== null);
    return catalog.search({ text, setId: query.setId, only: all });
  }, [catalog, text, query.setId, only, ofKind.data, ofRarity.data]);

  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, query.page), pages);
  const shown = found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  // Al cambiar la búsqueda se vuelve a la primera página.
  const change = (changes: Partial<CardQuery>) => onQuery({ ...query, page: 1, ...changes });

  if (ofKind.failed || ofRarity.failed) {
    return (
      <TcgdexFailed
        onRetry={() => {
          ofKind.retry();
          ofRarity.retry();
        }}
      />
    );
  }
  return (
    <>
      <div className="filters card-filters" role="search">
        <input
          className="search"
          type="search"
          value={query.text}
          maxLength={100}
          onChange={(e) => change({ text: e.target.value })}
          placeholder={t.cards.placeholder}
          aria-label={t.cards.search}
        />
        <select
          value={query.setId}
          onChange={(e) => change({ setId: e.target.value })}
          aria-label={t.cards.set}
        >
          <option value="">{t.cards.allSets}</option>
          {catalog.sets.map((set) => (
            <option key={set.id} value={set.id}>
              {set.name}
            </option>
          ))}
        </select>
        <select
          value={query.kind}
          onChange={(e) => change({ kind: e.target.value })}
          aria-label={t.cards.kind}
        >
          <option value="">{t.cards.allKinds}</option>
          {CARD_KINDS.map((kind: CardKind) => (
            <option key={kind} value={kind}>
              {t.cards.kinds[kind]}
            </option>
          ))}
        </select>
        <select
          value={query.rarity}
          onChange={(e) => change({ rarity: e.target.value })}
          aria-label={t.cards.rarity}
        >
          <option value="">{t.cards.allRarities}</option>
          {rarities.data?.map((rarity) => (
            <option key={rarity} value={rarity}>
              {rarity}
            </option>
          ))}
        </select>
      </div>
      {renderStart && isEmptyQuery({ ...query, text }) ? (
        renderStart(catalog)
      ) : (
        <>
          <p className="muted" role="status">
            {loading ? t.common.loading : t.cards.results(found.length)}
          </p>
          {!loading && found.length === 0 ? (
            <Empty>{t.cards.nothing}</Empty>
          ) : (
            <div className="card-grid catalog">
              {shown.map((card) => renderCard(card, catalog))}
            </div>
          )}
          {pages > 1 && (
            <nav className="pages" aria-label={t.cards.pages}>
              <button disabled={page === 1} onClick={() => onQuery({ ...query, page: page - 1 })}>
                {t.cards.previous}
              </button>
              <span>{t.cards.page(page, pages)}</span>
              <button
                disabled={page === pages}
                onClick={() => onQuery({ ...query, page: page + 1 })}
              >
                {t.cards.next}
              </button>
            </nav>
          )}
        </>
      )}
    </>
  );
}
