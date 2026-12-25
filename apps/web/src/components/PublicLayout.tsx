import { Link, Outlet } from 'react-router';
import { useT } from '../i18n';

/** Las pantallas que se ven sin entrar en la cuenta: sin menú, porque aún no hay nada que abrir. */
export function PublicLayout() {
  const t = useT();
  return (
    <main className="public-page">
      <Link to="/" className="brand public-brand">
        <img src="/favicon.svg" alt="" width={36} height={36} />
        <span>{t.nav.brand}</span>
      </Link>
      <Outlet />
      <p className="public-footer">
        <Link to="/privacidad">{t.privacy.title}</Link>
      </p>
    </main>
  );
}
