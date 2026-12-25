import type { Catalog } from '@pokehub/domain/catalog';
import { useState } from 'react';
import { ApiError } from '../../data/api';
import { useWants } from '../../data/hooks';
import { addManyToCollection, type Copies, fulfilWants } from '../../data/store';
import { useT } from '../../i18n';
import { CopyOptions } from './CopyOptions';
import { keyFor, usualOptions, variantsOfSets } from './copyKeys';

/** Cuántas copias se van a añadir de cada carta, por su id. */
export type Chosen = ReadonlyMap<string, number>;

interface Done {
  added: Copies[];
  copies: number;
  /** Las que estaban en los wants, con las copias conseguidas. */
  wanted: Map<string, number>;
}

const sumOf = (chosen: Chosen) => [...chosen.values()].reduce((sum, n) => sum + n, 0);

/** Lo que se va a añadir, con qué variante, idioma y estado, y el botón que lo guarda todo junto. */
export function AddPanel({
  catalog,
  chosen,
  onDone,
}: {
  catalog: Catalog;
  chosen: Chosen;
  onDone: () => void;
}) {
  const t = useT();
  const wants = useWants();
  const [options, setOptions] = useState(usualOptions);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const cards = new Map([...chosen].filter(([cardId]) => cardId !== ''));
  const copies = sumOf(cards);

  async function add() {
    setBusy(true);
    setFailed(false);
    setDone(null);
    try {
      const known = await variantsOfSets([...cards.keys()], catalog);
      const added = [...cards].map(([cardId, copies]) => ({
        key: keyFor(cardId, options, known),
        copies,
      }));
      await addManyToCollection(added);
      const wanted = new Map([...cards].filter(([id]) => wants?.some((want) => want.id === id)));
      setDone({ added, copies, wanted });
      onDone();
    } catch (error) {
      // Si lo que falla es guardar, lo dice el aviso de siempre.
      if (error instanceof ApiError) throw error;
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  async function undo({ added }: Done) {
    setBusy(true);
    try {
      await addManyToCollection(added.map(({ key, copies: n }) => ({ key, copies: -n })));
      setDone(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={copies === 0 && !done ? 'card add-panel idle' : 'card add-panel'}>
      <h2>{t.addMany.toAdd}</h2>
      <p role="status">
        {copies === 0 ? (
          <span className="muted">{t.addMany.nothing}</span>
        ) : (
          t.addMany.count(cards.size, copies)
        )}
      </p>
      <CopyOptions value={options} onChange={setOptions} />
      {copies > 0 && (
        <button className="primary" disabled={busy} onClick={() => void add()}>
          {busy ? t.addMany.adding : t.addMany.add(copies)}
        </button>
      )}
      {failed && (
        <p className="warning" role="alert">
          {t.cards.unreachable}
        </p>
      )}
      {done && (
        <div role="status">
          <p className="ok">{t.addMany.added(done.copies)}</p>
          <div className="filters">
            <button disabled={busy} onClick={() => void undo(done)}>
              {t.addMany.undo}
            </button>
            {done.wanted.size > 0 && (
              <button
                onClick={() =>
                  void fulfilWants(done.wanted).then(() => setDone({ ...done, wanted: new Map() }))
                }
              >
                {t.addMany.wanted(done.wanted.size)}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
