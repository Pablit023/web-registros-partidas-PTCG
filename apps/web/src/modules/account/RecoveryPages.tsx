// Las pantallas a las que llevan los correos: verificar la cuenta y cambiar una contraseña olvidada.

import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../../data/api';
import { useT } from '../../i18n';
import { AccountForm, AccountPage, EmailField, PasswordField } from './AccountForm';

/** El código del enlace va detrás de #, así que no llega a ningún servidor ni registro. */
function tokenFromHash(): string {
  return new URLSearchParams(window.location.hash.slice(1)).get('token') ?? '';
}

export function VerifyEmailPage() {
  const t = useT();
  const [token] = useState(tokenFromHash);
  const [done, setDone] = useState(false);

  // Se confirma con un botón: algunos programas de correo abren los enlaces por su cuenta.
  return (
    <AccountPage title={t.account.verifyTitle}>
      {done ? (
        <>
          <p className="ok">{t.account.verified}</p>
          <Link className="button primary" to="/entrar">
            {t.account.signIn}
          </Link>
        </>
      ) : token === '' ? (
        <p className="warning">{t.errors.invalid_token}</p>
      ) : (
        <AccountForm
          submitLabel={t.account.verifyButton}
          onSubmit={async () => {
            await api('POST', '/auth/verify-email', { token });
            setDone(true);
          }}
        >
          <p>{t.account.verifyIntro}</p>
        </AccountForm>
      )}
    </AccountPage>
  );
}

export function ForgotPasswordPage() {
  const t = useT();
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  return (
    <AccountPage title={t.account.forgot}>
      {done ? (
        <p>{t.account.resetSent}</p>
      ) : (
        <AccountForm
          submitLabel={t.account.sendLink}
          onSubmit={async () => {
            await api('POST', '/auth/request-password-reset', { email });
            setDone(true);
          }}
        >
          <p className="muted">{t.account.forgotHelp}</p>
          <EmailField value={email} onChange={setEmail} />
        </AccountForm>
      )}
      <p className="account-links">
        <Link to="/entrar">{t.account.signIn}</Link>
      </p>
    </AccountPage>
  );
}

export function ResetPasswordPage() {
  const t = useT();
  const [token] = useState(tokenFromHash);
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);
  return (
    <AccountPage title={t.account.newPassword}>
      {done ? (
        <>
          <p className="ok">{t.account.passwordChanged}</p>
          <Link className="button primary" to="/entrar">
            {t.account.signIn}
          </Link>
        </>
      ) : token === '' ? (
        <p className="warning">
          {t.errors.invalid_token} <Link to="/recuperar">{t.account.forgot}</Link>
        </p>
      ) : (
        <AccountForm
          submitLabel={t.common.save}
          onSubmit={async () => {
            await api('POST', '/auth/reset-password', { token, password });
            setDone(true);
          }}
        >
          <PasswordField
            label={t.account.newPassword}
            isNew
            value={password}
            onChange={setPassword}
          />
        </AccountForm>
      )}
    </AccountPage>
  );
}
