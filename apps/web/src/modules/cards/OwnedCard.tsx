import type { TcgdexCard } from '@pokehub/domain/catalog';
import { CARD_CONDITIONS, CARD_LANGUAGES, type CollectionKey } from '@pokehub/domain/collection';
import { type FormEvent, useState } from 'react';
import { useOwnedPiles } from '../../data/hooks';
import { addToCollection } from '../../data/store';
import { useT } from '../../i18n';
import { Pile } from './Pile';
import { usualKey, variantsOf } from './variants';

/** Las copias que tienes de una carta y el formulario para añadir más. */
export function OwnedCard({ card }: { card: TcgdexCard }) {
  const t = useT();
  const piles = useOwnedPiles(card.id);
  const [key, setKey] = useState<CollectionKey>(() => usualKey(card));
  const [copies, setCopies] = useState(1);
  const change = (changes: Partial<CollectionKey>) => setKey({ ...key, ...changes });

  function submit(event: FormEvent) {
    event.preventDefault();
    void addToCollection(key, copies).then(() => setCopies(1));
  }

  return (
    <section className="card">
      <h2>{t.collection.inYours}</h2>
      {piles?.length === 0 && <p className="muted">{t.collection.none}</p>}
      <ul className="people">
        {piles?.map((pile) => (
          <li key={pile.id}>
            <Pile pile={pile} />
          </li>
        ))}
      </ul>
      <form className="filters add-card" onSubmit={submit}>
        <input
          type="number"
          min={1}
          max={999}
          required
          value={copies || ''}
          onChange={(e) => setCopies(Number(e.target.value))}
          aria-label={t.collection.copies}
        />
        <select
          value={key.variant}
          onChange={(e) => change({ variant: e.target.value as CollectionKey['variant'] })}
          aria-label={t.collection.variant}
        >
          {variantsOf(card).map((variant) => (
            <option key={variant} value={variant}>
              {t.collection.variants[variant]}
            </option>
          ))}
        </select>
        <select
          value={key.language}
          onChange={(e) => change({ language: e.target.value as CollectionKey['language'] })}
          aria-label={t.settings.language}
        >
          {CARD_LANGUAGES.map((language) => (
            <option key={language} value={language}>
              {t.collection.languages[language]}
            </option>
          ))}
        </select>
        <select
          value={key.condition}
          onChange={(e) => change({ condition: e.target.value as CollectionKey['condition'] })}
          aria-label={t.collection.condition}
        >
          {CARD_CONDITIONS.map((condition) => (
            <option key={condition} value={condition}>
              {condition} · {t.collection.conditions[condition]}
            </option>
          ))}
        </select>
        <button type="submit" className="primary">
          {t.friends.add}
        </button>
      </form>
    </section>
  );
}
