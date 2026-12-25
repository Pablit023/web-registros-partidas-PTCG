import { cardImageUrl } from '@pokehub/domain/catalog';
import {
  countCopies,
  MAX_COPIES,
  movePick,
  type Pick,
  setPickQuantity,
} from '@pokehub/domain/picks';
import { CardImage } from '../../components/CardImage';
import { useT } from '../../i18n';
import type { ChangePicks } from './CardPicker';

/** Las cartas elegidas: cuántas copias, en qué orden y quitarlas. */
export function PickList({ picks, onChange }: { picks: Pick[]; onChange: ChangePicks }) {
  const t = useT();
  return (
    <section className="card">
      <div className="card-title-row">
        <h2>{t.create.chosen(picks.length, countCopies(picks))}</h2>
        {picks.length > 0 && <button onClick={() => onChange(() => [])}>{t.create.clear}</button>}
      </div>
      {picks.length === 0 && <p className="muted">{t.create.empty}</p>}
      <ol className="pick-list">
        {picks.map((pick, index) => (
          <li key={pick.id}>
            <CardImage src={pick.image && cardImageUrl(pick.image, 'low.webp')} />
            <span className="pick-name">
              {pick.name} <span className="muted">{pick.detail}</span>
              {!pick.image && <span className="muted"> · {t.create.noPhoto}</span>}
            </span>
            <span className="stepper">
              <button
                aria-label={t.collection.removeOne(pick.name)}
                onClick={() => onChange((all) => setPickQuantity(all, pick.id, pick.quantity - 1))}
              >
                −
              </button>
              <span role="status">{pick.quantity}</span>
              <button
                aria-label={t.collection.addOne(pick.name)}
                disabled={pick.quantity >= MAX_COPIES}
                onClick={() => onChange((all) => setPickQuantity(all, pick.id, pick.quantity + 1))}
              >
                +
              </button>
              <button
                aria-label={t.create.moveUp(pick.name)}
                disabled={index === 0}
                onClick={() => onChange((all) => movePick(all, pick.id, -1))}
              >
                ↑
              </button>
              <button
                aria-label={t.create.moveDown(pick.name)}
                disabled={index === picks.length - 1}
                onClick={() => onChange((all) => movePick(all, pick.id, 1))}
              >
                ↓
              </button>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
