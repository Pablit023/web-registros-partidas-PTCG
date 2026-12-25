import type { Catalog } from '@pokehub/domain/catalog';
import type { CollectionItem } from '@pokehub/domain/collection';
import {
  fileCodes,
  type FileMatch,
  isCardId,
  isOwnFile,
  matchFile,
  readCollectionFile,
} from '@pokehub/domain/collectionFile';
import { useState } from 'react';
import { Link } from 'react-router';
import { TcgdexFailed } from '../../components/CardBrowser';
import { PageHeader } from '../../components/ui';
import { ApiError } from '../../data/api';
import { loadSetIds, useCatalog } from '../../data/catalog';
import { useCollection } from '../../data/hooks';
import { addManyToCollection, type Copies, replaceCollection } from '../../data/store';
import { useT } from '../../i18n';
import { CopyOptions } from './CopyOptions';
import { keyFor, type Options, usualOptions, variantsOfSets } from './copyKeys';
import { FoundRow } from './ListImport';

const MAX_FILE = 20 * 1024 * 1024;
/** Cuántas de las que no se han encontrado se enseñan. */
const SHOWN = 50;

/** Una carta del archivo, con la edición elegida. `cardId` está vacío si no se ha encontrado. */
type Row = FileMatch & { cardId: string };

interface Read {
  /** Uno distinto cada vez, para empezar de cero aunque se elija el mismo archivo. */
  key: number;
  fileName: string;
  rows: Row[];
}

/** Traer la colección de un archivo JSON, de aquí o de otra app. */
export function ImportPage() {
  const t = useT();
  const items = useCollection();
  const catalog = useCatalog();
  const [read, setRead] = useState<Read | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function open(file: File, cards: Catalog) {
    setProblem(null);
    setRead(null);
    if (file.size > MAX_FILE) {
      setProblem(t.importCards.tooBig);
      return;
    }
    setBusy(true);
    try {
      const json: unknown = JSON.parse(await file.text());
      const found = readCollectionFile(json);
      if (!found?.length) {
        setProblem(t.importCards.noCards);
        return;
      }
      const matches = matchFile(found, cards, await loadSetIds(fileCodes(found, cards)));
      // Las de un archivo de aquí se conservan aunque TCGdex ya no las tenga.
      const own = isOwnFile(json);
      const rows = matches.map((match) => {
        const kept = own && match.id !== null && isCardId(match.id) ? match.id : '';
        return { ...match, cardId: match.choices[0]?.id ?? kept };
      });
      setRead((before) => ({ key: (before?.key ?? 0) + Date.now(), fileName: file.name, rows }));
    } catch (error) {
      setProblem(error instanceof SyntaxError ? t.settings.invalidJson : t.cards.unreachable);
    } finally {
      setBusy(false);
    }
  }

  if (!items) return null;
  const { data } = catalog;
  return (
    <>
      <PageHeader title={t.importCards.title}>
        <Link className="button" to="/coleccion">
          {t.nav.collection}
        </Link>
      </PageHeader>
      {catalog.failed ? (
        <TcgdexFailed onRetry={catalog.retry} />
      ) : !data ? (
        <p className="muted" role="status">
          {t.cards.loadingCatalog}
        </p>
      ) : (
        <>
          <section className="card import-file">
            <p className="muted">{t.importCards.help}</p>
            <label className="button primary file-button">
              {busy ? t.importCards.reading : t.importCards.choose}
              <input
                type="file"
                accept="application/json,.json"
                className="sr-only"
                disabled={busy}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) void open(file, data);
                }}
              />
            </label>
            {read && <span className="file-name">{read.fileName}</span>}
            {problem && (
              <p className="warning" role="alert">
                {problem}
              </p>
            )}
          </section>
          {read && <Review key={read.key} rows={read.rows} items={items} catalog={data} />}
        </>
      )}
    </>
  );
}

/** Lo que trae el archivo, para repasarlo antes de guardarlo. */
function Review({
  rows: initial,
  items,
  catalog,
}: {
  rows: Row[];
  items: CollectionItem[];
  catalog: Catalog;
}) {
  const t = useT();
  const [rows, setRows] = useState(initial);
  const found = rows.filter((row) => row.cardId !== '');
  const missing = rows.filter((row) => row.cardId === '');
  // Las que se saben seguras no hace falta mirarlas una a una.
  const doubtful = rows.flatMap((row, index) => (row.choices.length > 1 ? [{ row, index }] : []));

  return (
    <div className="split">
      <section className="card">
        <h2>{t.addMany.found(found.length)}</h2>
        {missing.length === 0 && <p className="ok">{t.importCards.allFound}</p>}
        {doubtful.length > 0 && (
          <>
            <p className="warning">{t.addMany.checkEdition(doubtful.length)}</p>
            <ol className="pick-list">
              {doubtful.map(({ row, index }) => (
                <FoundRow
                  key={index}
                  row={row}
                  catalog={catalog}
                  onChange={(changes) =>
                    setRows(
                      rows.flatMap((one, i) => {
                        if (i !== index) return [one];
                        const next = { ...one, ...changes };
                        return next.quantity > 0 ? [next] : [];
                      }),
                    )
                  }
                />
              ))}
            </ol>
          </>
        )}
        {missing.length > 0 && (
          <div className="warning">
            {t.importCards.notFound(missing.length)}
            <ul>
              {missing.slice(0, SHOWN).map((row, index) => (
                <li key={index}>
                  {row.quantity} × {row.label}
                </li>
              ))}
              {missing.length > SHOWN && <li>{t.importCards.andMore(missing.length - SHOWN)}</li>}
            </ul>
          </div>
        )}
      </section>
      <div className="split-end">
        {found.length > 0 && <SavePanel rows={found} items={items} catalog={catalog} />}
      </div>
    </div>
  );
}

const pilesOf = (items: CollectionItem[]): Copies[] =>
  items.map((item) => ({ key: item, copies: item.quantity, addedAt: item.addedAt }));

function SavePanel({
  rows,
  items,
  catalog,
}: {
  rows: Row[];
  items: CollectionItem[];
  catalog: Catalog;
}) {
  const t = useT();
  const [replace, setReplace] = useState(false);
  const [options, setOptions] = useState<Options>(usualOptions);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState<{ text: string; undo: () => Promise<void> } | null>(null);
  const copies = rows.reduce((sum, row) => sum + row.quantity, 0);
  const owned = items.reduce((sum, item) => sum + item.quantity, 0);
  const incomplete = rows.some((row) => !row.variant || !row.language || !row.condition);

  async function save() {
    if (replace && owned > 0 && !window.confirm(t.importCards.confirmReplace(owned))) return;
    setBusy(true);
    setFailed(false);
    try {
      const variantsOf = await variantsOfSets(
        rows.filter((row) => !row.variant).map((row) => row.cardId),
        catalog,
      );
      const added = rows.map(({ cardId, quantity, addedAt, variant, language, condition }) => {
        const usual = keyFor(cardId, options, variantsOf);
        const key = {
          cardId,
          variant: variant ?? usual.variant,
          language: language ?? usual.language,
          condition: condition ?? usual.condition,
        };
        return { key, copies: quantity, addedAt };
      });
      const before = pilesOf(items);
      await (replace ? replaceCollection : addManyToCollection)(added);
      setDone({
        text: replace ? t.importCards.replaced(copies) : t.addMany.added(copies),
        undo: () => replaceCollection(before),
      });
    } catch (error) {
      // Si lo que falla es guardar, lo dice el aviso de siempre.
      if (error instanceof ApiError) throw error;
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  async function undo(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
      setDone(null);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <section className="card">
        <p className="ok" role="status">
          {done.text}
        </p>
        <div className="filters">
          <button disabled={busy} onClick={() => void undo(done.undo)}>
            {t.addMany.undo}
          </button>
          <Link className="button primary" to="/coleccion">
            {t.nav.collection}
          </Link>
        </div>
      </section>
    );
  }
  return (
    <section className="card add-panel">
      <h2>{t.addMany.toAdd}</h2>
      <p>{t.addMany.count(new Set(rows.map((row) => row.cardId)).size, copies)}</p>
      {owned > 0 && (
        <fieldset className="import-mode">
          <legend>{t.importCards.mode}</legend>
          <label className="check">
            <input type="radio" checked={!replace} onChange={() => setReplace(false)} />
            {t.importCards.sum}
          </label>
          <label className="check">
            <input type="radio" checked={replace} onChange={() => setReplace(true)} />
            {t.importCards.replace}
          </label>
          <p className={replace ? 'warning' : 'muted'}>
            {replace ? t.importCards.replaceHelp(owned) : t.importCards.sumHelp}
          </p>
        </fieldset>
      )}
      {incomplete && (
        <>
          <p className="muted">{t.importCards.defaults}</p>
          <CopyOptions value={options} onChange={setOptions} />
        </>
      )}
      <button className="primary" disabled={busy} onClick={() => void save()}>
        {busy
          ? t.addMany.adding
          : replace
            ? t.importCards.replaceWith(copies)
            : t.addMany.add(copies)}
      </button>
      {failed && (
        <p className="warning" role="alert">
          {t.cards.unreachable}
        </p>
      )}
    </section>
  );
}
