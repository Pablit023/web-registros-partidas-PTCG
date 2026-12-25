import { useEffect, useRef } from 'react';
import { CardImage } from '../../components/CardImage';
import { useT } from '../../i18n';
import type { ImageOfName } from './useNameImages';

/** Unas cartas en grande: un Pokémon con lo que lleva, o un descarte entero. */
export function CardsDialog({
  title,
  cards,
  imageOf,
  onClose,
}: {
  title: string;
  cards: string[];
  imageOf: ImageOfName;
  onClose: () => void;
}) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);

  const counts = new Map<string, number>();
  for (const card of cards) counts.set(card, (counts.get(card) ?? 0) + 1);
  const few = counts.size <= 4;
  return (
    <dialog
      ref={ref}
      className={few ? 'cards-dialog few' : 'cards-dialog'}
      aria-label={title}
      onClose={onClose}
      // Pulsar fuera, que es pulsar el propio diálogo, también cierra.
      onClick={(event) => event.target === event.currentTarget && ref.current?.close()}
    >
      <div>
        <header className="card-title-row">
          <h2>{title}</h2>
          <button onClick={() => ref.current?.close()}>{t.common.close}</button>
        </header>
        <ul>
          {[...counts].map(([card, count]) => (
            <li key={card}>
              <CardImage src={imageOf(card, few ? 'high.webp' : 'low.webp')} />
              <span>
                {count > 1 && `${count} × `}
                {card}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  );
}
