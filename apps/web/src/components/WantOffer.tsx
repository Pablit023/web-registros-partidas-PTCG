import { useCatalog } from '../data/catalog';
import { useWant } from '../data/hooks';
import { setWant } from '../data/store';
import { setWantOffer, useWantOffer, type WantOffer as Offer } from '../data/wantOffer';
import { useT } from '../i18n';

/** El aviso de que acabas de añadir a la colección una carta que buscabas. */
export function WantOffer() {
  const offer = useWantOffer();
  return offer && <OfferNotice key={offer.cardId} offer={offer} />;
}

function OfferNotice({ offer: { cardId, copies } }: { offer: Offer }) {
  const t = useT();
  const want = useWant(cardId);
  const name = useCatalog().data?.get(cardId)?.name ?? cardId;
  if (!want) return null;
  const left = Math.max(want.quantity - copies, 0);
  return (
    <div className="notice" role="status">
      <span>{t.wants.offer(name)}</span>
      <span className="notice-actions">
        <button
          className="primary"
          onClick={() => void setWant(cardId, { quantity: left }).then(() => setWantOffer(null))}
        >
          {left > 0 ? t.wants.leave(left) : t.wants.remove}
        </button>
        <button onClick={() => setWantOffer(null)}>{t.wants.keep}</button>
      </span>
    </div>
  );
}
