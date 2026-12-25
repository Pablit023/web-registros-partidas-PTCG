import { codesOf, matchCardList, parseCardList } from '@pokehub/domain/cardList';
import { cardImageUrl, type Catalog, type CatalogCard } from '@pokehub/domain/catalog';
import { MAX_QUANTITY } from '@pokehub/domain/collection';
import { useState } from 'react';
import { TcgdexFailed } from '../../components/CardBrowser';
import { CardImage } from '../../components/CardImage';
import { loadSetIds } from '../../data/catalog';
import { useT } from '../../i18n';

/** Una línea de la lista, con la carta elegida. `cardId` está vacío si no se ha encontrado. */
export interface ListRow {
  line: string;
  quantity: number;
  cardId: string;
  choices: CatalogCard[];
}

const PLACEHOLDER = '4 Dreepy TWM 128\nTWM 130 x2\n3 Ultra Ball';

/** Pegar una lista, buscar sus cartas y repasarlas antes de añadirlas. */
export function ListImport({
  catalog,
  text,
  onText,
  rows,
  onRows,
}: {
  catalog: Catalog;
  text: string;
  onText: (text: string) => void;
  rows: ListRow[] | null;
  onRows: (rows: ListRow[] | null) => void;
}) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function find() {
    setBusy(true);
    setFailed(false);
    try {
      const lines = parseCardList(text);
      const matches = matchCardList(lines, catalog, await loadSetIds(codesOf(lines)));
      onRows(
        matches.map(({ line, quantity, choices }) => ({
          line,
          quantity,
          choices,
          cardId: choices[0]?.id ?? '',
        })),
      );
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  const found = rows?.filter((row) => row.cardId !== '') ?? [];
  const notFound = rows?.filter((row) => row.cardId === '') ?? [];
  const doubtful = found.filter((row) => row.choices.length > 1).length;
  const change = (row: ListRow, changes: Partial<ListRow>) =>
    onRows(
      (rows ?? []).flatMap((one) => {
        if (one !== row) return [one];
        const next = { ...one, ...changes };
        return next.quantity > 0 ? [next] : [];
      }),
    );

  return (
    <>
      <section className="card">
        <label className="field">
          {t.addMany.list}
          <textarea
            rows={8}
            value={text}
            maxLength={100_000}
            onChange={(e) => onText(e.target.value)}
            placeholder={PLACEHOLDER}
          />
        </label>
        <p className="muted">{t.addMany.listHelp}</p>
        <button disabled={busy || text.trim() === ''} onClick={() => void find()}>
          {busy ? t.addMany.finding : t.addMany.find}
        </button>
      </section>
      {failed && <TcgdexFailed onRetry={() => void find()} />}
      {rows && (
        <section className="card">
          <h2 role="status">{t.addMany.found(found.length)}</h2>
          {doubtful > 0 && <p className="warning">{t.addMany.checkEdition(doubtful)}</p>}
          {notFound.length > 0 && (
            <div className="warning">
              {t.addMany.notFound}:
              <ul>
                {notFound.map((row, index) => (
                  <li key={index}>{row.line}</li>
                ))}
              </ul>
            </div>
          )}
          <ol className="pick-list">
            {found.map((row, index) => (
              <FoundRow
                key={`${index}|${row.line}`}
                row={row}
                catalog={catalog}
                onChange={(changes) => change(row, changes)}
              />
            ))}
          </ol>
        </section>
      )}
    </>
  );
}

export function FoundRow({
  row,
  catalog,
  onChange,
}: {
  row: Omit<ListRow, 'line'>;
  catalog: Catalog;
  onChange: (changes: Partial<ListRow>) => void;
}) {
  const t = useT();
  const card = catalog.get(row.cardId);
  if (!card) return null;
  const detail = (one: CatalogCard) => `${catalog.setNameOf(one)} · ${one.localId}`;
  return (
    <li>
      <CardImage src={card.image && cardImageUrl(card.image, 'low.webp')} />
      <span className="pick-name">
        {card.name}{' '}
        {row.choices.length > 1 ? (
          <select
            value={row.cardId}
            onChange={(e) => onChange({ cardId: e.target.value })}
            aria-label={t.addMany.edition(card.name)}
          >
            {row.choices.map((one) => (
              <option key={one.id} value={one.id}>
                {detail(one)}
              </option>
            ))}
          </select>
        ) : (
          <span className="muted">{detail(card)}</span>
        )}
      </span>
      <span className="stepper">
        <button
          aria-label={t.collection.removeOne(card.name)}
          onClick={() => onChange({ quantity: row.quantity - 1 })}
        >
          −
        </button>
        <span role="status">{row.quantity}</span>
        <button
          aria-label={t.collection.addOne(card.name)}
          disabled={row.quantity >= MAX_QUANTITY}
          onClick={() => onChange({ quantity: row.quantity + 1 })}
        >
          +
        </button>
      </span>
    </li>
  );
}
