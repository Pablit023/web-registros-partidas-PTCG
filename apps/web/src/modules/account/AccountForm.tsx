// Piezas comunes de las pantallas de la cuenta.

import { PASSWORD_MAX, PASSWORD_MIN } from '@pokehub/domain/account';
import { type FormEvent, type ReactNode, useState } from 'react';
import { type ApiErrorCode, errorCode } from '../../data/api';
import { useT } from '../../i18n';

/** Una pantalla de la cuenta: una tarjeta estrecha y centrada. */
export function AccountPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card account-card">
      <h1>{title}</h1>
      {children}
    </section>
  );
}

/** Un formulario que manda sus datos a la API y enseña el error, si lo hay. */
export function AccountForm({
  submitLabel,
  danger = false,
  onSubmit,
  children,
}: {
  submitLabel: string;
  /** Si lo que hace no se puede deshacer. */
  danger?: boolean;
  onSubmit: () => Promise<void>;
  children: ReactNode;
}) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiErrorCode | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onSubmit();
    } catch (e) {
      setError(errorCode(e));
    }
    setBusy(false);
  }

  return (
    <form onSubmit={(e) => void submit(e)}>
      {children}
      {error && (
        <p className="warning" role="alert">
          {t.errors[error]}
        </p>
      )}
      <button type="submit" className={danger ? 'danger' : 'primary'} disabled={busy}>
        {busy ? t.account.sending : submitLabel}
      </button>
    </form>
  );
}

export function EmailField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const t = useT();
  return (
    <label className="field">
      {t.account.email}
      <input
        type="email"
        name="email"
        autoComplete="email"
        required
        maxLength={254}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

/** `isNew`: para elegir una contraseña; si no, para escribir la que ya se tiene. */
export function PasswordField({
  label,
  isNew,
  value,
  onChange,
}: {
  label: string;
  isNew: boolean;
  value: string;
  onChange: (value: string) => void;
}) {
  const t = useT();
  const [visible, setVisible] = useState(false);
  return (
    <div className="field">
      <label className="field">
        {label}
        <input
          type={visible ? 'text' : 'password'}
          name={isNew ? 'new-password' : 'password'}
          autoComplete={isNew ? 'new-password' : 'current-password'}
          required
          minLength={isNew ? PASSWORD_MIN : undefined}
          maxLength={PASSWORD_MAX}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
      {isNew && <span>{t.account.passwordHelp(PASSWORD_MIN)}</span>}
      <label className="check">
        <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
        {t.account.showPassword}
      </label>
    </div>
  );
}
