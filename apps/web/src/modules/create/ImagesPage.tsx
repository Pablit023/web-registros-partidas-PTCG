import { MAX_COLUMNS, MIN_COLUMNS, type Pick, suggestedColumns } from '@pokehub/domain/picks';
import { useEffect, useState } from 'react';
import { imageFileName, shareOrDownload } from '../../canvas';
import { PageHeader } from '../../components/ui';
import { useT } from '../../i18n';
import { CardPicker } from './CardPicker';
import { type CardsImageOptions, renderCardsImage } from './cardsImage';
import { PickList } from './PickList';
import { usePicks } from './usePicks';

/** Hacer una imagen con unas cartas para guardarla o compartirla. */
export function ImagesPage() {
  const t = useT();
  const [picks, setPicks] = usePicks('imagen');
  return (
    <>
      <PageHeader title={t.nav.images} />
      <p className="muted">{t.create.imagesHelp}</p>
      <div className="split wide-end">
        <CardPicker picks={picks} onChange={setPicks} />
        <div className="split-end">
          <PickList picks={picks} onChange={setPicks} />
          {picks.length > 0 && <Preview picks={picks} />}
        </div>
      </div>
    </>
  );
}

interface Rendered {
  blob: Blob;
  url: string;
  missing: string[];
}

function Preview({ picks }: { picks: Pick[] }) {
  const t = useT();
  const [title, setTitle] = useState('');
  const [columns, setColumns] = useState<number | null>(null);
  const [showQuantities, setShowQuantities] = useState(true);
  const [done, setDone] = useState<string | null>(null);
  const shownColumns = columns ?? suggestedColumns(picks.length);
  const { image, busy, failed } = useCardsImage({
    picks,
    columns: shownColumns,
    title: title.trim(),
    showQuantities,
    brand: t.nav.brand,
  });

  async function share() {
    if (!image) return;
    const name = title.trim() || t.nav.images;
    const result = await shareOrDownload(image.blob, imageFileName(name, 'cartas'), name);
    setDone(result === 'cancelled' ? null : t.create[result]);
  }

  return (
    <section className="card">
      <h2>{t.create.image}</h2>
      <div className="filters image-options">
        <label className="field">
          {t.create.title}
          <input value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="field">
          {t.create.columns(shownColumns)}
          <input
            type="range"
            min={MIN_COLUMNS}
            max={MAX_COLUMNS}
            value={shownColumns}
            onChange={(e) => setColumns(Number(e.target.value))}
          />
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={showQuantities}
            onChange={(e) => setShowQuantities(e.target.checked)}
          />
          {t.create.quantities}
        </label>
      </div>
      <div className="form-actions">
        <button className="primary" disabled={busy || !image} onClick={() => void share()}>
          {t.create.save}
        </button>
        <span className="muted" role="status">
          {failed ? t.create.failed : busy ? t.create.drawing : done}
        </span>
      </div>
      {image && image.missing.length > 0 && (
        <p className="muted">{t.create.missingPhotos(image.missing.join(', '))}</p>
      )}
      {image && <img className="image-preview" src={image.url} alt={t.create.preview} />}
    </section>
  );
}

/** Dibuja la imagen cada vez que cambia algo, sin hacerlo a cada tecla. */
function useCardsImage(options: CardsImageOptions) {
  const key = JSON.stringify(options);
  const [result, setResult] = useState<{ key: string; image: Rendered | null } | null>(null);

  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      renderCardsImage(JSON.parse(key) as CardsImageOptions).then(
        ({ blob, missing }) => {
          if (current) setResult({ key, image: { blob, missing, url: URL.createObjectURL(blob) } });
        },
        () => current && setResult({ key, image: null }),
      );
    }, 300);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [key]);

  const url = result?.image?.url;
  useEffect(() => (url ? () => URL.revokeObjectURL(url) : undefined), [url]);
  const upToDate = result?.key === key;
  return {
    // Mientras se dibuja la nueva se sigue viendo la anterior.
    image: result?.image ?? null,
    busy: !upToDate,
    failed: upToDate && result.image === null,
  };
}
