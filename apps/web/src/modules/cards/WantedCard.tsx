import { useWant } from '../../data/hooks';
import { setWant } from '../../data/store';
import { useT } from '../../i18n';
import { WantEditor } from './WantEditor';

/** En la ficha de una carta, si la buscas y cuántas. */
export function WantedCard({ cardId, name }: { cardId: string; name: string }) {
  const t = useT();
  const want = useWant(cardId);
  if (want === undefined) return null;
  return (
    <section className="card">
      <h2>{t.wants.inYours}</h2>
      {want ? (
        <WantEditor want={want} name={name} />
      ) : (
        <button onClick={() => void setWant(cardId, {})}>♡ {t.wants.add}</button>
      )}
    </section>
  );
}
