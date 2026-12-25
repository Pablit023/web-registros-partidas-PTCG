import { normalizeCardNumber } from '@pokehub/domain/cardNames';
import { parseNumbers } from '@pokehub/domain/cardList';
import type { Catalog } from '@pokehub/domain/catalog';
import { MAX_QUANTITY } from '@pokehub/domain/collection';
import { type FormEvent, useMemo, useState } from 'react';
import { CatalogTile } from '../../components/CatalogTile';
import { useT } from '../../i18n';
import type { Chosen } from './AddPanel';

/** Las cartas de una expansión, para marcar cuántas copias se añaden de cada una. */
export function SetPicker({
  catalog,
  setId,
  owned,
  marked,
  onMarked,
}: {
  catalog: Catalog;
  setId: string;
  owned: ReadonlyMap<string, number>;
  marked: Chosen;
  onMarked: (marked: Chosen) => void;
}) {
  const t = useT();
  const cards = useMemo(() => catalog.search({ text: '', setId }), [catalog, setId]);
  const missing = cards.filter((card) => !owned.has(card.id));

  function add(ids: string[], copies = 1) {
    const next = new Map(marked);
    for (const id of ids) {
      const quantity = Math.min((next.get(id) ?? 0) + copies, MAX_QUANTITY);
      if (quantity > 0) next.set(id, quantity);
      else next.delete(id);
    }
    onMarked(next);
  }

  /** Marca una copia de cada carta que no la tenga ya marcada. */
  const markOne = (ids: string[]) => add(ids.filter((id) => !marked.has(id)));

  return (
    <>
      <section className="card">
        <p className="muted">{t.addMany.tapHelp}</p>
        <div className="filters">
          <button onClick={() => markOne(cards.map((card) => card.id))}>
            {t.addMany.oneOfEach}
          </button>
          {missing.length > 0 && missing.length < cards.length && (
            <button onClick={() => markOne(missing.map((card) => card.id))}>
              {t.addMany.missing(missing.length)}
            </button>
          )}
          <button
            disabled={!cards.some((card) => marked.has(card.id))}
            onClick={() =>
              add(
                cards.map((card) => card.id),
                -MAX_QUANTITY,
              )
            }
          >
            {t.addMany.clear}
          </button>
          <Numbers cards={cards} onAdd={add} />
        </div>
      </section>
      <div className="card-grid catalog">
        {cards.map((card) => {
          const quantity = marked.get(card.id) ?? 0;
          const have = owned.get(card.id) ?? 0;
          return (
            <div key={card.id} className="catalog-cell">
              <button
                className={
                  quantity > 0 ? 'catalog-tile pick-tile chosen' : 'catalog-tile pick-tile'
                }
                aria-label={t.collection.addOne(`${card.name} ${card.localId}`)}
                onClick={() => add([card.id])}
              >
                <CatalogTile card={card} setName={catalog.setNameOf(card)} />
                {quantity > 0 && <span className="pick-count">×{quantity}</span>}
              </button>
              <div className="quick-add">
                {quantity > 0 && (
                  <button
                    aria-label={t.collection.removeOne(`${card.name} ${card.localId}`)}
                    onClick={() => add([card.id], -1)}
                  >
                    −
                  </button>
                )}
                <span className="muted">{have > 0 && t.collection.have(have)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

/** Marcar cartas escribiendo sus números: lo más rápido con un montón de cartas delante. */
function Numbers({
  cards,
  onAdd,
}: {
  cards: { id: string; localId: string }[];
  onAdd: (ids: string[]) => void;
}) {
  const t = useT();
  const [text, setText] = useState('');
  const [unknown, setUnknown] = useState<string[]>([]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const byNumber = new Map(cards.map((card) => [normalizeCardNumber(card.localId), card.id]));
    const ids: string[] = [];
    const notFound: string[] = [];
    for (const number of parseNumbers(text)) {
      const id = byNumber.get(normalizeCardNumber(number));
      if (id) ids.push(id);
      else notFound.push(number);
    }
    onAdd(ids);
    setUnknown([...new Set(notFound)]);
    setText('');
  }

  return (
    <form className="numbers" onSubmit={submit}>
      <input
        value={text}
        maxLength={1000}
        onChange={(e) => {
          setText(e.target.value);
          setUnknown([]);
        }}
        placeholder="1-20, 45, 45, 130"
        aria-label={t.addMany.numbers}
      />
      <button type="submit" disabled={text.trim() === ''}>
        {t.addMany.mark}
      </button>
      {unknown.length > 0 && (
        <span className="warning" role="status">
          {t.addMany.unknownNumbers(unknown.slice(0, 20).join(', '))}
        </span>
      )}
    </form>
  );
}
