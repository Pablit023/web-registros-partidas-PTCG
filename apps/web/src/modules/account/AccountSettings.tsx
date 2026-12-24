import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../../data/api';
import { signOut, useSession } from '../../data/session';
import { useT } from '../../i18n';
import { AccountForm, PasswordField } from './AccountForm';

/** La pestaña «Cuenta» de Ajustes. */
export function AccountSettings() {
  const t = useT();
  const session = useSession();
  if (session.state === 'loading') return null;
  if (session.state !== 'signed-in') {
    return (
      <section className="card">
        <h2>{t.account.title}</h2>
        <p className="muted">
          {session.state === 'offline' ? t.errors.offline : t.account.signedOut}
        </p>
        <div className="form-actions start">
          <Link className="button primary" to="/entrar">
            {t.account.signIn}
          </Link>
          <Link className="button" to="/registro">
            {t.account.signUp}
          </Link>
        </div>
      </section>
    );
  }
  return (
    <>
      <section className="card">
        <h2>{session.user.username}</h2>
        <p className="muted">{session.user.email}</p>
        <div className="form-actions start">
          <button onClick={() => void signOut().catch(() => undefined)}>{t.account.signOut}</button>
          <button onClick={() => void signOut(true).catch(() => undefined)}>
            {t.account.signOutEverywhere}
          </button>
        </div>
      </section>
      <ChangePassword />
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
