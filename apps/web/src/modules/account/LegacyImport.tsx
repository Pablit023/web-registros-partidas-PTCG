import type { Backup } from '@pokehub/domain/sync';
import { useEffect, useState } from 'react';
import { errorCode } from '../../data/api';
import { readLegacyData } from '../../data/legacy';
import { importBackup } from '../../data/store';
import { useT } from '../../i18n';

/** Ofrece llevar a la cuenta lo que la app guardaba antes solo en este navegador, si hay algo. */
export function LegacyImport() {
  const t = useT();
  const [data, setData] = useState<Backup | null>(null);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | 'busy' | null>(null);

  useEffect(() => {
    let current = true;
    readLegacyData().then(
      (found) => current && setData(found),
      () => undefined,
    );
    return () => {
      current = false;
    };
  }, []);

  if (!data) return null;

  async function bring(backup: Backup) {
    setStatus('busy');
    try {
      await importBackup(backup, 'merge');
      setStatus({ ok: true, text: t.legacy.done });
    } catch (error) {
      setStatus({ ok: false, text: t.errors[errorCode(error)] });
    }
  }

  return (
    <section className="card">
      <h2>{t.legacy.title}</h2>
      <p>{t.legacy.found(data.games.length, data.decks.length)}</p>
      <p className="muted">{t.legacy.help}</p>
      <div className="form-actions start">
        <button className="primary" disabled={status === 'busy'} onClick={() => void bring(data)}>
          {status === 'busy' ? t.account.sending : t.legacy.bring}
        </button>
      </div>
      {status !== null && status !== 'busy' && (
        <p className={status.ok ? 'ok' : 'warning'} role="status">
          {status.text}
        </p>
      )}
    </section>
  );
}
