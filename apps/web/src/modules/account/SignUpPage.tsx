import { USERNAME_MAX, USERNAME_MIN, USERNAME_PATTERN } from '@pokehub/domain/account';
import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../../data/api';
import { useT } from '../../i18n';
import { AccountForm, AccountPage, EmailField, PasswordField } from './AccountForm';

export function SignUpPage() {
  const t = useT();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);

  async function submit() {
    await api('POST', '/auth/sign-up', { username, email, password });
    setDone(true);
  }

  if (done) {
    return (
      <AccountPage title={t.account.almost}>
        <p>{t.account.checkEmail}</p>
        {import.meta.env.DEV && <p className="muted">{t.account.devMail}</p>}
        <Link to="/entrar">{t.account.signIn}</Link>
      </AccountPage>
    );
  }

  return (
    <AccountPage title={t.account.signUp}>
      <AccountForm submitLabel={t.account.signUp} onSubmit={submit}>
        <label className="field">
          {t.account.username}
          <input
            name="username"
            autoComplete="username"
            required
            minLength={USERNAME_MIN}
            maxLength={USERNAME_MAX}
            pattern={USERNAME_PATTERN.source.slice(1, -1)}
            title={t.account.usernameHelp(USERNAME_MIN, USERNAME_MAX)}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <span>{t.account.usernameHelp(USERNAME_MIN, USERNAME_MAX)}</span>
        </label>
        <EmailField value={email} onChange={setEmail} />
        <PasswordField label={t.account.password} isNew value={password} onChange={setPassword} />
      </AccountForm>
      <p className="account-links">
        <Link to="/entrar">{t.account.haveAccount}</Link>
      </p>
    </AccountPage>
  );
}
