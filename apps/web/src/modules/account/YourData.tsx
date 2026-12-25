import type { AccountRecord } from '@pokehub/domain/social';
import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../../data/api';
import { deleteAccount } from '../../data/session';
import { exportBackup } from '../../data/store';
import { downloadJson } from '../../download';
import { useT } from '../../i18n';
import { AccountForm, PasswordField } from './AccountForm';

/** Llevarse todo lo que se guarda de la cuenta. */
export function DownloadData() {
  const t = useT();
  const [done, setDone] = useState(false);
  return (
    <section className="card account-settings">
      <h2>{t.account.yourData}</h2>
      <p className="muted">
        {t.account.yourDataHelp} <Link to="/privacidad">{t.privacy.title}</Link>
      </p>
      <AccountForm
        submitLabel={t.account.downloadData}
        onSubmit={async () => {
          setDone(false);
          const account = await api<AccountRecord>('GET', '/me/account');
          const backup = await exportBackup();
          const day = backup.exportedAt.slice(0, 10);
          // Es una copia de seguridad con más cosas, así que también se puede restaurar.
          downloadJson({ ...backup, account }, `${t.account.dataFile}-${day}.json`);
          setDone(true);
        }}
      >
        {null}
      </AccountForm>
      {done && (
        <p className="ok" role="status">
          {t.account.dataDownloaded}
        </p>
      )}
    </section>
  );
}

/** Borrar la cuenta. Pide la contraseña, por si alguien coge el ordenador con la sesión abierta. */
export function DeleteAccount() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  return (
    <section className="card account-settings">
      <h2>{t.account.deleteTitle}</h2>
      <p>{t.account.deleteHelp}</p>
      {open ? (
        <AccountForm
          submitLabel={t.account.deleteConfirm}
          danger
          onSubmit={() => deleteAccount(password)}
        >
          <PasswordField
            label={t.account.currentPassword}
            isNew={false}
            value={password}
            onChange={setPassword}
          />
        </AccountForm>
      ) : (
        <button className="danger" onClick={() => setOpen(true)}>
          {t.account.deleteTitle}
        </button>
      )}
    </section>
  );
}
