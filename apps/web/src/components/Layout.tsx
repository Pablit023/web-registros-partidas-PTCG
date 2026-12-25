import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { db } from '../data/db';
import { usePeople } from '../data/people';
import { useSession } from '../data/session';
import { useActiveTournament } from '../data/hooks';
import { applyLanguage, useT } from '../i18n';
import { type Section, sectionOf, SECTIONS } from '../sections';
import { applySound } from '../sound';
import { applyTheme } from '../theme';
import { applyFont, applyFontSize } from '../typography';
import { ErrorNotice } from './ErrorNotice';
import { SectionIcon } from './SectionIcon';
import { WantOffer } from './WantOffer';

/**
 * Arriba, las áreas de la app, siempre a mano (en el móvil van abajo, donde llega el pulgar). Dentro de
 * un área solo salen sus páginas, con su color, para que se note en cuál estás.
 */
export function Layout() {
  const t = useT();
  const { pathname } = useLocation();
  const section = sectionOf(pathname);
  useSavedPreferences();

  return (
    <div className={section ? `app section-${section.id}` : 'app'}>
      <header className="topbar">
        <Link to="/" className="brand">
          <img src="/favicon.svg" alt="" width={28} height={28} />
          <span>{t.nav.brand}</span>
        </Link>
        <nav className="areas" aria-label={t.nav.label}>
          {SECTIONS.map((area) => (
            <Link
              key={area.id}
              to={area.links[0].to}
              className={`area section-${area.id}${area === section ? ' active' : ''}`}
              aria-current={area === section ? 'true' : undefined}
            >
              <span className="area-icon">
                <SectionIcon id={area.id} />
                {area.id === 'people' && <PendingRequests />}
              </span>
              {t.nav.groups[area.id]}
            </Link>
          ))}
        </nav>
        <div className="topbar-end">
          <ActiveTournament />
          <AccountLink />
        </div>
      </header>
      {section && <SectionPages section={section} />}
      <main className="content">
        <ErrorNotice />
        <WantOffer />
        <Outlet />
      </main>
    </div>
  );
}

/** Las páginas del área en la que estás. */
function SectionPages({ section }: { section: Section }) {
  const t = useT();
  const { pathname } = useLocation();
  const bar = useRef<HTMLElement>(null);
  // Con la letra grande o en otro idioma no caben todas en el móvil: que se vea en cuál estás.
  useEffect(() => {
    const nav = bar.current;
    const page = nav?.querySelector<HTMLElement>('.active');
    if (nav && page) nav.scrollLeft = page.offsetLeft - (nav.clientWidth - page.offsetWidth) / 2;
  }, [pathname]);
  return (
    <nav ref={bar} className="pages-bar" aria-label={t.nav.groups[section.id]}>
      {section.links.map((link) => (
        <NavLink key={link.to} to={link.to} end={link.end} className="page-link">
          {t.nav[link.label]}
          {link.to === '/amigos' && <PendingRequests />}
        </NavLink>
      ))}
    </nav>
  );
}

/** Lo elegido en Ajustes manda, también cuando llega de una copia o de otro dispositivo. */
function useSavedPreferences(): void {
  const settings = useLiveQuery(() => db.settings.get('settings'));
  const loaded = settings !== undefined;
  const { language, theme, font, fontSize, sound, soundVolume } = settings ?? {};

  useEffect(() => {
    if (loaded) applyLanguage(language ?? null);
  }, [loaded, language]);
  useEffect(() => {
    if (loaded) applyTheme(theme ?? null);
  }, [loaded, theme]);
  useEffect(() => {
    if (loaded) applyFont(font ?? null);
  }, [loaded, font]);
  useEffect(() => {
    if (loaded) applyFontSize(fontSize ?? null);
  }, [loaded, fontSize]);
  useEffect(() => {
    applySound(sound, soundVolume);
  }, [sound, soundVolume]);
}

/** Recordatorio del modo torneo, con enlace al torneo. */
function ActiveTournament() {
  const t = useT();
  const tournament = useActiveTournament();
  if (!tournament) return null;
  return (
    <Link to={`/torneos/${tournament.id}`} className="tournament-mode">
      <span className="tournament-mode-label">{t.nav.tournamentMode}</span>
      <span className="tournament-mode-name">{tournament.name}</span>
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

/** Tu cuenta y los ajustes, con el nombre con el que has entrado. */
function AccountLink() {
  const t = useT();
  const session = useSession();
  return (
    <NavLink to="/ajustes" className="nav-account">
      {session.state === 'signed-in' && (
        <span className="nav-username">{session.user.username}</span>
      )}
      <svg
        viewBox="0 0 24 24"
        width={22}
        height={22}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M4 7h9m5 0h2M4 17h2m5 0h9M15.5 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM8.5 14.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z" />
      </svg>
      <span className="sr-only">{t.nav.settings}</span>
    </NavLink>
  );
}
