import { MAX_COLUMNS, MIN_COLUMNS, type Pick, suggestedColumns } from '@pokehub/domain/picks';
import { useState } from 'react';
import { imageFileName, shareOrDownload } from '../../canvas';
import { PageHeader } from '../../components/ui';
import { useT } from '../../i18n';
import { CardPicker } from './CardPicker';
import { PickList } from './PickList';
import { useCardsImage } from './useCardsImage';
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
