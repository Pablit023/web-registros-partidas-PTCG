import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { api, errorCode } from '../../data/api';
import { signIn, useSession } from '../../data/session';
import { useT } from '../../i18n';
import { AccountForm, AccountPage, EmailField, PasswordField } from './AccountForm';

export function SignInPage() {
  const t = useT();
  const navigate = useNavigate();
  const session = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [unverified, setUnverified] = useState(false);
  const [resent, setResent] = useState(false);

  if (session.state === 'signed-in') return <Navigate to="/" replace />;

  async function submit() {
    setUnverified(false);
    setResent(false);
    try {
      await signIn(email, password);
    } catch (error) {
      setUnverified(errorCode(error) === 'email_not_verified');
      throw error;
    }
    navigate('/');
  }

  return (
    <AccountPage title={t.account.signIn}>
      <AccountForm submitLabel={t.account.signIn} onSubmit={submit}>
        <EmailField value={email} onChange={setEmail} />
        <PasswordField
          label={t.account.password}
          isNew={false}
          value={password}
          onChange={setPassword}
        />
      </AccountForm>
      {unverified && !resent && (
        <p>
          <button
            type="button"
            onClick={() =>
              void api('POST', '/auth/resend-verification', { email })
                .catch(() => undefined)
                .then(() => setResent(true))
            }
          >
            {t.account.resend}
          </button>
        </p>
      )}
      {resent && <p className="ok">{t.account.checkEmail}</p>}
      <p className="account-links">
        <Link to="/recuperar">{t.account.forgot}</Link>
        <Link to="/registro">{t.account.noAccount}</Link>
      </p>
    </AccountPage>
  );
}
