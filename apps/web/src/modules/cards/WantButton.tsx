import { useWant } from '../../data/hooks';
import { setWant } from '../../data/store';
import { useT } from '../../i18n';

/** El corazón que pone una carta en tus wants o la quita. */
export function WantButton({ cardId, name }: { cardId: string; name: string }) {
  const t = useT();
  const want = useWant(cardId);
  return (
    <button
      className="want-button"
      aria-pressed={Boolean(want)}
      aria-label={t.wants.want(name)}
      title={t.nav.wants}
      disabled={want === undefined}
      onClick={() => void setWant(cardId, { quantity: want ? 0 : 1 })}
    >
      {want ? '♥' : '♡'}
    </button>
  );
}
