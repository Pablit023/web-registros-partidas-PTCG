import { cardImageUrl } from '@pokehub/domain/catalog';
import { type Pick, pickSheets } from '@pokehub/domain/picks';
import { type CSSProperties, useState } from 'react';
import { PageHeader } from '../../components/ui';
import { useT } from '../../i18n';
import { CardPicker } from './CardPicker';
import { PickList } from './PickList';
import { usePhotos } from './usePhotos';
import { usePicks } from './usePicks';

const PER_SHEET = 9;
/** Milímetros entre cartas. Con más de 3 no cabrían tres filas en un A4 con márgenes de impresora. */
const GAPS = [0, 1, 2, 3];

const photoOf = (pick: Pick) => pick.image && cardImageUrl(pick.image, 'high.webp');

/** Preparar hojas de proxies a tamaño real e imprimirlas o guardarlas como PDF. */
export function ProxiesPage() {
  const t = useT();
  const [picks, setPicks] = usePicks('proxies');
  return (
    <>
      <PageHeader title={t.nav.proxies} />
      <p className="muted">{t.proxies.help}</p>
      <div className="split wide-end">
        <CardPicker picks={picks} onChange={setPicks} />
        <div className="split-end">
          <PickList picks={picks} onChange={setPicks} />
          {picks.length > 0 && <Sheets picks={picks} />}
        </div>
      </div>
    </>
  );
}

function Sheets({ picks }: { picks: Pick[] }) {
  const t = useT();
  const [gap, setGap] = useState(0);
  const [cutLines, setCutLines] = useState(true);
  const sheets = pickSheets(picks, PER_SHEET);
  const { ready, failed } = usePhotos(picks.flatMap((pick) => photoOf(pick) ?? []));
  const hasPhoto = (pick: Pick) => {
    const photo = photoOf(pick);
    return photo !== undefined && !failed.has(photo);
  };
  const missing = ready ? picks.filter((pick) => !hasPhoto(pick)) : [];

  return (
    <section className="card proxies">
      <h2>{t.proxies.sheets(sheets.length)}</h2>
      <div className="filters image-options">
        <label className="field">
          {t.proxies.gap}
          <select value={gap} onChange={(e) => setGap(Number(e.target.value))}>
            {GAPS.map((mm) => (
              <option key={mm} value={mm}>
                {mm} mm
              </option>
            ))}
          </select>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={cutLines}
            onChange={(e) => setCutLines(e.target.checked)}
          />
          {t.proxies.cutLines}
        </label>
      </div>
      {missing.length > 0 && (
        <p className="proxy-warning" role="alert">
          {t.create.missingPhotos(missing.map((pick) => pick.name).join(', '))}
        </p>
      )}
      <div className="form-actions">
        <button className="primary" disabled={!ready} onClick={() => window.print()}>
          {t.proxies.print}
        </button>
        <span className="muted" role="status">
          {!ready && t.proxies.loading}
        </span>
      </div>
      <p className="muted">{t.proxies.printHelp}</p>
      <div className="proxy-sheets" style={{ '--gap': gap } as CSSProperties}>
        {sheets.map((sheet, index) => (
          <div key={index} className={cutLines ? 'proxy-sheet cut-lines' : 'proxy-sheet'}>
            <div className="proxy-grid">
              {sheet.map((pick, position) => (
                <div key={position} className="proxy">
                  {hasPhoto(pick) ? (
                    <img src={photoOf(pick)} alt={pick.name} />
                  ) : (
                    <span className="proxy-name">
                      {pick.name}
                      <small>{pick.detail}</small>
                    </span>
                  )}
                  <span className="proxy-mark">PROXY</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
