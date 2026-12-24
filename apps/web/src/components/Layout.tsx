import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { db } from '../data/db';
import { startDiskSync, stopDiskSync, useDiskStatus } from '../data/diskSync';
import { useActiveTournament } from '../data/hooks';
import { applyLanguage, type Messages, useT } from '../i18n';
import { applySound } from '../sound';
import { applyTheme } from '../theme';
import { applyFont, applyFontSize } from '../typography';
import { formatTime } from './ui';

const LINKS: { to: string; label: keyof Messages['nav']; end?: boolean }[] = [
  { to: '/', label: 'history', end: true },
  { to: '/partidas/nueva', label: 'newGame' },
  { to: '/torneos', label: 'tournaments' },
  { to: '/estadisticas', label: 'stats' },
  { to: '/perfiles', label: 'profiles' },
  { to: '/mazos', label: 'decks' },
  { to: '/meta', label: 'meta' },
  { to: '/ajustes', label: 'settings' },
];

export function Layout() {
  const t = useT();
  const settings = useLiveQuery(() => db.settings.get('settings'));
  const saveToDisk = settings?.saveToDisk;
  const language = settings?.language;
  const loaded = settings !== undefined;

  // El idioma guardado manda; también cuando llega de una copia restaurada o del ordenador.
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

  useEffect(() => {
    if (!saveToDisk) return;
    void startDiskSync();
    return stopDiskSync;
  }, [saveToDisk]);

  return (
    <div className="app">
      <nav className="sidebar" aria-label={t.nav.label}>
        <div className="brand">
          <img src="/favicon.svg" alt="" width={28} height={28} />
          <span>{t.nav.brand}</span>
        </div>
        {LINKS.map((link) => (
          <NavLink key={link.to} to={link.to} end={link.end} className="nav-link">
            {t.nav[link.label]}
          </NavLink>
        ))}
        <ActiveTournament />
        <DiskIndicator />
      </nav>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}

function DiskIndicator() {
  const t = useT();
  const status = useDiskStatus();
  if (status.state === 'off') return null;
  const text = {
    loading: t.disk.loading,
    saving: t.disk.saving,
    saved: status.state === 'saved' ? t.disk.saved(formatTime(status.at)) : '',
    error: t.disk.error,
  }[status.state];
  return (
    <Link
      to="/ajustes"
      className={status.state === 'error' ? 'disk-status error' : 'disk-status'}
      title={status.state === 'error' ? status.message : undefined}
      role="status"
    >
      {text}
    </Link>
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
