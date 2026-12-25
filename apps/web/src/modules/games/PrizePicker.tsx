// Elige hasta 6 cartas del mazo como premios. Cada carta se puede elegir tantas veces como copias tiene.
// Cada carta sale con su foto, si TCGdex la tiene (ver cardImages.ts).

import { imageOf, useCardImages } from '../../data/cardImages';
import { logNameOf } from '@pokehub/domain/cardNames';
import { PRIZE_COUNT } from '@pokehub/domain/prizes';
import type { DeckCard, PrizeCard } from '@pokehub/domain/types';
import { CardImage } from '../../components/CardImage';
import { useT } from '../../i18n';
import { playSound } from '../../sound';

export { PRIZE_COUNT };

const cardKey = (card: { name: string; set: string; number: string }) =>
  `${card.name}|${card.set}|${card.number}`;

interface Props {
  cards: DeckCard[];
  prizes: PrizeCard[];
  onChange: (prizes: PrizeCard[]) => void;
  /** Sin los 6 huecos de arriba, cuando la página ya los enseña a su manera. */
  hideSlots?: boolean;
}

export function PrizePicker({ cards, prizes, onChange, hideSlots = false }: Props) {
  const t = useT();
  const used = new Map<string, number>();
  for (const prize of prizes) used.set(cardKey(prize), (used.get(cardKey(prize)) ?? 0) + 1);
  const full = prizes.length >= PRIZE_COUNT;
  const images = useCardImages(cards);

  const add = (card: DeckCard) => {
    playSound('prize');
    onChange([
      ...prizes,
      {
        name: card.name,
        logName: card.logName,
        set: card.set,
        number: card.number,
        taken: false,
      },
    ]);
  };
  const remove = (index: number) => {
    playSound('unprize');
    onChange(prizes.filter((_, i) => i !== index));
  };

  return (
    <div className="prize-picker">
      {!hideSlots && (
        <div className="prize-slots" aria-label={t.prizes.chosen}>
          {Array.from({ length: PRIZE_COUNT }, (_, i) => {
            const prize = prizes[i];
            return prize ? (
              <button
                key={i}
                className="prize-slot filled"
                onClick={() => remove(i)}
                title={t.prizes.remove}
              >
                <CardImage src={imageOf(images, prize)} className="card-thumb" />
                <span className="prize-name">{logNameOf(prize)}</span>
                <span className="remove">×</span>
              </button>
            ) : (
              <div key={i} className="prize-slot">
                {t.common.prize(i + 1)}
              </div>
            );
          })}
        </div>
      )}
      <div className="card-groups">
        {(['pokemon', 'trainer', 'energy'] as const).map((category) => {
          const group = cards.filter((card) => card.category === category);
          if (group.length === 0) return null;
          return (
            <div key={category} className="card-group">
              <h3>{t.categories[category]}</h3>
              <div className="card-grid">
                {group.map((card) => {
                  const left = card.count - (used.get(cardKey(card)) ?? 0);
                  return (
                    <button
                      key={cardKey(card)}
                      className={`card-tile cat-${category}`}
                      disabled={full || left <= 0}
                      onClick={() => add(card)}
                    >
                      <CardImage src={imageOf(images, card)} category={category} />
                      <span className="card-count">×{left}</span>
                      <span className="card-name" title={card.logName ? card.name : undefined}>
                        {logNameOf(card)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
