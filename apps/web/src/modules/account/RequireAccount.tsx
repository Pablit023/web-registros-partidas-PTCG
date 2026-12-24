import { type ReactNode, useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { type ApiErrorCode, errorCode } from '../../data/api';
import { refreshSession, useSession } from '../../data/session';
import { openAccount, refreshAccount } from '../../data/store';
import { useT } from '../../i18n';
import { AccountPage } from './AccountForm';

/** Las pantallas que cuelgan de aquí solo salen con la cuenta abierta y sus datos cargados. */
export function RequireAccount() {
  const t = useT();
  const session = useSession();
  const { pathname, search } = useLocation();
  switch (session.state) {
    case 'loading':
      return <Loading text={t.common.loading} />;
    case 'offline':
      return <Failed code="offline" onRetry={() => void refreshSession()} />;
    case 'signed-out':
      return <Navigate to="/entrar" replace state={{ from: pathname + search }} />;
    case 'signed-in':
      return (
        <AccountData key={session.user.id} userId={session.user.id}>
          <Outlet />
        </AccountData>
      );
  }
}

function AccountData({ userId, children }: { userId: string; children: ReactNode }) {
  const t = useT();
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<'opening' | 'ready' | ApiErrorCode>('opening');

  useEffect(() => {
    let current = true;
    openAccount(userId).then(
      () => current && setStatus('ready'),
      (error: unknown) => current && setStatus(errorCode(error)),
    );
    return () => {
      current = false;
    };
  }, [userId, attempt]);

  // Al volver a la app se traen los cambios hechos en otro dispositivo.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refreshAccount().catch(() => undefined);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  if (status === 'ready') return children;
  if (status === 'opening') return <Loading text={t.account.loadingData} />;
  return (
    <Failed
      code={status}
      onRetry={() => {
        setStatus('opening');
        setAttempt(attempt + 1);
      }}
    />
  );
}

function Loading({ text }: { text: string }) {
  return (
    <p className="account-loading muted" role="status">
      {text}
    </p>
  );
}

function Failed({ code, onRetry }: { code: ApiErrorCode; onRetry: () => void }) {
  const t = useT();
  return (
    <main className="public-page">
      <AccountPage title={t.account.cannotOpen}>
        <p>{t.errors[code]}</p>
        <button className="primary" onClick={onRetry}>
          {t.common.retry}
        </button>
      </AccountPage>
    </main>
  );
}
