import { useState } from 'react';
import { ApiError } from '../../data/api';
import { addToCollection } from '../../data/store';
import { useT } from '../../i18n';
import { usualKeyOf } from './variants';

/** Añade una copia a la colección sin salir de la lista, y dice cuántas tienes. */
export function QuickAdd({ cardId, name, owned }: { cardId: string; name: string; owned: number }) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function add() {
    setBusy(true);
    setFailed(false);
    try {
      await addToCollection(await usualKeyOf(cardId), 1);
    } catch (error) {
      // Si lo que falla es guardar, lo dice el aviso de siempre.
      if (error instanceof ApiError) throw error;
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="quick-add">
      <button disabled={busy} onClick={() => void add()} aria-label={t.collection.addOne(name)}>
        +
      </button>
      <span className="muted" role="status">
        {failed ? t.cards.addFailed : owned > 0 && t.collection.have(owned)}
      </span>
    </div>
  );
}
