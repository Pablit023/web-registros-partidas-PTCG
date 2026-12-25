import type { Catalog } from '@pokehub/domain/catalog';
import type { CollectionItem } from '@pokehub/domain/collection';
import { exportCollection } from '@pokehub/domain/collectionFile';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { TcgdexFailed } from '../../components/CardBrowser';
import { CatalogTile } from '../../components/CatalogTile';
import { Empty, PageHeader, Tile } from '../../components/ui';
import { loadValues, useCatalog } from '../../data/catalog';
import { useCollection } from '../../data/hooks';
import { downloadJson } from '../../download';
import { useT } from '../../i18n';
import { cardPath } from './cardPath';
import { formatMoney } from './money';
import { Pile } from './Pile';
import { WantButton } from './WantButton';

const PAGE_SIZE = 48;

/** Las cartas que tienes: buscarlas, contar cuántas, qué llevas de cada expansión y cuánto valen. */
export function CollectionPage() {
  const t = useT();
  const items = useCollection();
  const catalog = useCatalog();
  if (!items) return null;
  return (
    <>
      <PageHeader title={t.nav.collection}>
        {items.length > 0 && (
          <button onClick={() => exportToFile(items, catalog.data, t.importCards.fileName)}>
            {t.importCards.export}
          </button>
        )}
        <Link className="button" to="/coleccion/importar">
          {t.importCards.import}
        </Link>
        <Link className="button" to="/coleccion/anadir">
          {t.addMany.title}
        </Link>
        <Link className="button primary" to="/cartas">
          {t.collection.addCards}
        </Link>
      </PageHeader>
      <p className="muted">{t.collection.private}</p>
      {items.length === 0 ? (
        <Empty>
          {t.collection.empty} <Link to="/cartas">{t.nav.cards}</Link> ·{' '}
          <Link to="/coleccion/anadir">{t.addMany.title}</Link> ·{' '}
          <Link to="/coleccion/importar">{t.importCards.import}</Link>
        </Empty>
      ) : catalog.failed ? (
        <TcgdexFailed onRetry={catalog.retry} />
      ) : catalog.data ? (
        <Collection items={items} catalog={catalog.data} />
      ) : (
        <p className="muted" role="status">
          {t.cards.loadingCatalog}
        </p>
      )}
    </>
  );
}

function exportToFile(items: CollectionItem[], catalog: Catalog | undefined, name: string) {
  const file = exportCollection(items, catalog, new Date().toISOString());
  downloadJson(file, `${name}-${file.exportedAt.slice(0, 10)}.json`);
}

function Collection({ items, catalog }: { items: CollectionItem[]; catalog: Catalog }) {
  const t = useT();
  const [params, setParams] = useSearchParams();
  const setId = params.get('expansion') ?? '';
  const [text, setText] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);

  const piles = useMemo(() => {
    const byCard = new Map<string, CollectionItem[]>();
    for (const item of items) {
      const known = byCard.get(item.cardId);
      if (known) known.push(item);
      else byCard.set(item.cardId, [item]);
    }
    return byCard;
  }, [items]);
  const ownedIds = useMemo(() => new Set(piles.keys()), [piles]);
  const found = useMemo(
    () => catalog.search({ text, setId, only: [ownedIds] }),
    [catalog, text, setId, ownedIds],
  );
  // Lo que TCGdex haya quitado de su catálogo tampoco se pierde de vista.
  const unknown = useMemo(
    () => (text || setId ? [] : [...ownedIds].filter((id) => !catalog.get(id))),
    [catalog, ownedIds, text, setId],
  );
  const sets = useMemo(() => {
    const counts = new Map<string, number>();
    for (const id of ownedIds) {
      const set = catalog.get(id)?.setId;
      if (set) counts.set(set, (counts.get(set) ?? 0) + 1);
    }
    return catalog.sets.flatMap((set) => {
      const have = counts.get(set.id);
      return have ? [{ ...set, have }] : [];
    });
  }, [catalog, ownedIds]);
  const copies = items.reduce((sum, item) => sum + item.quantity, 0);

  function chooseSet(id: string) {
    setParams(id ? { expansion: id } : {}, { replace: true });
    setLimit(PAGE_SIZE);
  }

  return (
    <>
      <div className="split end-first">
        <div>
          <div className="filters" role="search">
            <input
              className="search"
              type="search"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setLimit(PAGE_SIZE);
              }}
              placeholder={t.cards.placeholder}
              aria-label={t.collection.search}
            />
            <select
              value={setId}
              onChange={(e) => chooseSet(e.target.value)}
              aria-label={t.cards.set}
            >
              <option value="">{t.cards.allSets}</option>
              {sets.map((set) => (
                <option key={set.id} value={set.id}>
                  {set.name}
                </option>
              ))}
            </select>
            {setId && (
              <Link to={`/cartas?expansion=${encodeURIComponent(setId)}`}>
                {t.collection.wholeSet}
              </Link>
            )}
          </div>
          {found.length === 0 && unknown.length === 0 && <Empty>{t.cards.nothing}</Empty>}
          <div className="card-grid catalog owned">
            {found.slice(0, limit).map((card) => (
              <div key={card.id} className="catalog-cell">
                <Link to={cardPath(card.id)} className="catalog-tile">
                  <CatalogTile card={card} setName={catalog.setNameOf(card)} />
                </Link>
                {piles.get(card.id)?.map((pile) => (
                  <Pile key={pile.id} pile={pile} />
                ))}
                <WantButton cardId={card.id} name={card.name} />
              </div>
            ))}
            {found.length <= limit &&
              unknown.map((id) => (
                <div key={id} className="catalog-cell">
                  <span className="card-name">{id}</span>
                  {piles.get(id)?.map((pile) => (
                    <Pile key={pile.id} pile={pile} />
                  ))}
                </div>
              ))}
          </div>
          {found.length > limit && (
            <p className="pages">
              <button onClick={() => setLimit(limit + PAGE_SIZE)}>
                {t.collection.more(found.length - limit)}
              </button>
            </p>
          )}
        </div>
        <div className="split-end">
          <div className="tiles">
            <Tile label={t.collection.copies} value={String(copies)} />
            <Tile label={t.collection.different} value={String(ownedIds.size)} />
          </div>
          <Value items={items} />
          <details className="card">
            <summary>{t.collection.progress(sets.length)}</summary>
            <ul className="set-progress">
              {sets.map((set) => {
                const total = Math.max(set.total, set.have);
                return (
                  <li key={set.id}>
                    <button className="link" onClick={() => chooseSet(set.id)}>
                      {set.name}
                    </button>
                    <progress max={total} value={set.have} aria-label={set.name} />
                    <span className="muted">
                      {set.have}/{total} · {Math.floor((set.have / total) * 100)}%
                    </span>
                  </li>
                );
              })}
            </ul>
          </details>
        </div>
      </div>
    </>
  );
}

type ValueStatus = { done: number; total: number } | { value: number; missing: number };

/** El valor aproximado. Se calcula al pedirlo, porque hay que preguntar el precio carta a carta. */
function Value({ items }: { items: CollectionItem[] }) {
  const t = useT();
  const [status, setStatus] = useState<ValueStatus | null>(null);
  const running = useRef<AbortController | null>(null);
  useEffect(() => () => running.current?.abort(), []);

  async function calculate() {
    const controller = new AbortController();
    running.current?.abort();
    running.current = controller;
    const ids = [...new Set(items.map((item) => item.cardId))];
    setStatus({ done: 0, total: ids.length });
    const values = await loadValues(ids, controller.signal, (done) => {
      if (!controller.signal.aborted) setStatus({ done, total: ids.length });
    });
    if (controller.signal.aborted) return;
    let value = 0;
    let missing = 0;
    for (const { cardId, variant, quantity } of items) {
      const prices = values.get(cardId);
      const price = variant === 'reverse' ? (prices?.reverse ?? prices?.normal) : prices?.normal;
      if (price == null) missing += quantity;
      else value += price * quantity;
    }
    setStatus({ value, missing });
  }

  const busy = status !== null && 'done' in status;
  return (
    <section className="card collection-value">
      <div className="card-title-row">
        <h2>{t.collection.value}</h2>
        <button disabled={busy} onClick={() => void calculate()}>
          {t.collection.calculate}
        </button>
      </div>
      <div role="status">
        {busy && t.collection.calculating(status.done, status.total)}
        {status !== null && 'value' in status && (
          <>
            <strong className="big-value">{formatMoney(status.value)}</strong>
            {status.missing > 0 && (
              <p className="muted">{t.collection.withoutPrice(status.missing)}</p>
            )}
          </>
        )}
      </div>
      <p className="muted">{t.collection.valueHelp}</p>
    </section>
  );
}
