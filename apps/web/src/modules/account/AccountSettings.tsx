import { useState } from 'react';
import { api } from '../../data/api';
import { signOut, useSession } from '../../data/session';
import { useT } from '../../i18n';
import { AccountForm, PasswordField } from './AccountForm';
import { DeleteAccount, DownloadData } from './YourData';

/** La pestaña «Cuenta» de Ajustes. */
export function AccountSettings() {
  const t = useT();
  const session = useSession();
  if (session.state !== 'signed-in') return null;
  return (
    <>
      <section className="card">
        <h2>{session.user.username}</h2>
        <p className="muted">{session.user.email}</p>
        <div className="form-actions start">
          <button onClick={() => void signOut()}>{t.account.signOut}</button>
          <button onClick={() => void signOut(true)}>{t.account.signOutEverywhere}</button>
        </div>
      </section>
      <ChangePassword />
      <DownloadData />
      <DeleteAccount />
    </>
  );
}

function ChangePassword() {
  const t = useT();
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);
  return (
    <section className="card account-settings">
      <h2>{t.account.changePassword}</h2>
      <p className="muted">{t.account.changePasswordHelp}</p>
      <AccountForm
        submitLabel={t.common.save}
        onSubmit={async () => {
          setDone(false);
          await api('POST', '/auth/change-password', { currentPassword, password });
          setCurrentPassword('');
          setPassword('');
          setDone(true);
        }}
      >
        <PasswordField
          label={t.account.currentPassword}
          isNew={false}
          value={currentPassword}
          onChange={setCurrentPassword}
        />
        <PasswordField
          label={t.account.newPassword}
          isNew
          value={password}
          onChange={setPassword}
        />
      </AccountForm>
      {done && <p className="ok">{t.account.passwordChanged}</p>}
    </section>
  );
}
