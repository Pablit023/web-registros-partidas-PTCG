import type { CollectionItem } from '@pokehub/domain/collection';
import { addToCollection } from '../../data/store';
import { gotCopies } from '../../data/wantOffer';
import { useT } from '../../i18n';

/** Un montón de copias iguales, con botones para sumar y quitar. */
export function Pile({ pile }: { pile: CollectionItem }) {
  const t = useT();
  const label = [
    t.collection.variants[pile.variant],
    t.collection.languages[pile.language],
    pile.condition,
  ].join(' · ');
  return (
    <span className="pile">
      <span className="pile-label" title={t.collection.conditions[pile.condition]}>
        {label}
      </span>
      <span className="stepper">
        <button
          onClick={() => void addToCollection(pile, -1)}
          aria-label={t.collection.removeOne(label)}
        >
          −
        </button>
        <span role="status">{pile.quantity}</span>
        <button onClick={() => void gotCopies(pile, 1)} aria-label={t.collection.addOne(label)}>
          +
        </button>
      </span>
    </span>
  );
}
