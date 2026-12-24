import { type Want, WANT_NOTES_MAX } from '@pokehub/domain/wants';
import { useState } from 'react';
import { setWant } from '../../data/store';
import { useT } from '../../i18n';

/** Cuántas copias buscas de una carta y tu nota. */
export function WantEditor({ want, name }: { want: Want; name: string }) {
  const t = useT();
  const [notes, setNotes] = useState(want.notes);
  const setQuantity = (quantity: number) => void setWant(want.id, { quantity });
  return (
    <div className="want-editor">
      <span className="stepper">
        <button
          onClick={() => setQuantity(want.quantity - 1)}
          aria-label={want.quantity > 1 ? t.collection.removeOne(name) : t.wants.remove}
        >
          −
        </button>
        <span role="status">{want.quantity}</span>
        <button
          onClick={() => setQuantity(want.quantity + 1)}
          aria-label={t.collection.addOne(name)}
        >
          +
        </button>
      </span>
      <input
        value={notes}
        maxLength={WANT_NOTES_MAX}
        placeholder={t.wants.notes}
        aria-label={`${t.wants.notes}: ${name}`}
        onChange={(e) => setNotes(e.target.value)}
        onBlur={() => {
          if (notes.trim() !== want.notes) void setWant(want.id, { notes: notes.trim() });
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
        }}
      />
    </div>
  );
}
