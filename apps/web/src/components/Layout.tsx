import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { db } from '../data/db';
import { usePeople } from '../data/people';
import { useSession } from '../data/session';
import { useActiveTournament } from '../data/hooks';
import { applyLanguage, useT } from '../i18n';
import { SECTIONS } from '../sections';
import { applySound } from '../sound';
import { applyTheme } from '../theme';
import { applyFont, applyFontSize } from '../typography';
import { ErrorNotice } from './ErrorNotice';
import { WantOffer } from './WantOffer';

export function Layout() {
  const t = useT();
  const { pathname } = useLocation();
  // Se guarda dónde se abrió el menú del móvil: al ir a otra pantalla se cierra solo.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const menuOpen = openAt === pathname;
  const settings = useLiveQuery(() => db.settings.get('settings'));
  const language = settings?.language;
  const loaded = settings !== undefined;

  // El idioma guardado manda; también cuando llega de una copia o de otro dispositivo.
  useEffect(() => {
    if (loaded) applyLanguage(language ?? null);
  }, [loaded, language]);

  // Igual con el tema.
  const theme = settings?.theme;
  useEffect(() => {
    if (loaded) applyTheme(theme ?? null);
  }, [loaded, theme]);

  // Y con la letra.
  const font = settings?.font;
  const fontSize = settings?.fontSize;
  useEffect(() => {
    if (loaded) applyFont(font ?? null);
  }, [loaded, font]);
  useEffect(() => {
    if (loaded) applyFontSize(fontSize ?? null);
  }, [loaded, fontSize]);

  // Y con los sonidos.
  const sound = settings?.sound;
  const soundVolume = settings?.soundVolume;
  useEffect(() => {
    applySound(sound, soundVolume);
  }, [sound, soundVolume]);

  return (
    <div className="app">
      <nav className="sidebar" aria-label={t.nav.label}>
        <div className="sidebar-top">
          <Link to="/" className="brand">
            <img src="/favicon.svg" alt="" width={28} height={28} />
            <span>{t.nav.brand}</span>
          </Link>
          {/* Solo en el móvil: la barra se pliega y este botón la abre. */}
          <button
            type="button"
            className="menu-button"
            aria-expanded={menuOpen}
            aria-controls="app-menu"
            onClick={() => setOpenAt(menuOpen ? null : pathname)}
          >
            {t.nav.menu}
          </button>
        </div>
        <div id="app-menu" className={menuOpen ? 'menu open' : 'menu'}>
          <NavLink to="/" end className="nav-link">
            {t.nav.home}
          </NavLink>
          {SECTIONS.filter((section) => section.links.length > 0).map((section) => (
            <div
              key={section.id}
              className="nav-group"
              role="group"
              aria-labelledby={`nav-${section.id}`}
            >
              <span id={`nav-${section.id}`} className="nav-heading">
                {t.nav.groups[section.id]}
              </span>
              {section.links.map((link) => (
                <NavLink key={link.to} to={link.to} end={link.end} className="nav-link">
                  {t.nav[link.label]}
                  {link.to === '/amigos' && <PendingRequests />}
                </NavLink>
              ))}
            </div>
          ))}
          <NavLink to="/ajustes" className="nav-link nav-settings">
            {t.nav.settings}
          </NavLink>
          <AccountLink />
          <ActiveTournament />
        </div>
      </nav>
      <main className="content">
        <ErrorNotice />
        <WantOffer />
        <Outlet />
      </main>
    </div>
  );
}

/** Recordatorio del modo torneo en la barra lateral, con enlace al torneo. */
function ActiveTournament() {
  const t = useT();
  const tournament = useActiveTournament();
  if (!tournament) return null;
  return (
    <Link to={`/torneos/${tournament.id}`} className="tournament-mode">
      <span className="tournament-mode-label">{t.nav.tournamentMode}</span>
      <span>{tournament.name}</span>
    </Link>
  );
}

/** Cuántas solicitudes de amistad tienes sin contestar. */
function PendingRequests() {
  const t = useT();
  const pending = usePeople()?.received.length ?? 0;
  if (pending === 0) return null;
  return (
    <span className="nav-badge" title={t.friends.pending(pending)}>
      <span aria-hidden="true">{pending}</span>
      <span className="sr-only">{t.friends.pending(pending)}</span>
    </span>
  );
}

/** Tu cuenta, con el nombre con el que has entrado. */
function AccountLink() {
  const session = useSession();
  if (session.state !== 'signed-in') return null;
  return (
    <NavLink to="/ajustes?seccion=account" className="nav-account">
      {session.user.username}
    </NavLink>
  );
}
