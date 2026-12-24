// Piezas pequeñas que se repiten en varias pantallas.

import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { profileId } from '@pokehub/domain/profiles';
import type { GameResult } from '@pokehub/domain/types';
import { getLocale, useT } from '../i18n';

/** Victoria, derrota o empate; pulsar el elegido lo quita. */
export function ResultPicker({
  value,
  onChange,
}: {
  value: GameResult | null;
  onChange: (result: GameResult | null) => void;
}) {
  const t = useT();
  return (
    <div className="segmented" role="radiogroup" aria-label={t.resultLabel}>
      {(['win', 'loss', 'tie'] as const).map((r) => (
        <button
          key={r}
          role="radio"
          aria-checked={value === r}
          className={value === r ? `selected sel-${r}` : ''}
          onClick={() => onChange(value === r ? null : r)}
        >
          {t.results[r]}
        </button>
      ))}
    </div>
  );
}

export function ResultBadge({ result }: { result: GameResult | null }) {
  const t = useT();
  if (result === null) return <span className="badge badge-pending">{t.results.pending}</span>;
  return <span className={`badge badge-${result}`}>{t.results[result]}</span>;
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="page-header">
      <h1>{title}</h1>
      {children && <div className="page-actions">{children}</div>}
    </header>
  );
}

/** Fueguito para las rachas de victorias y cubito de hielo para las de derrotas. */
export const STREAK_ICONS = { win: '🔥', loss: '🧊' } as const;

/** Un recuadro con un dato grande, como los de Estadísticas. */
export function Tile({
  label,
  value,
  detail,
}: {
  label: string;
  value: ReactNode;
  detail?: string;
}) {
  return (
    <div className="tile">
      <span className="tile-label">{label}</span>
      <span className="tile-value">{value}</span>
      {detail && <span className="muted">{detail}</span>}
    </div>
  );
}

/** La dirección del perfil de un nombre de TCG Live. */
export function profilePath(username: string): string {
  return `/perfiles/${encodeURIComponent(profileId(username))}`;
}

/** Estrella junto al nombre de un amigo. */
export function FriendStar() {
  const t = useT();
  return (
    <span className="friend-star" title={t.profiles.friend}>
      <span aria-hidden="true">★</span>
      <span className="sr-only">{t.profiles.friend}</span>
    </span>
  );
}

/** El nombre de una persona, enlazado a su perfil, con una estrella si es amigo. Sin nombre, una raya. */
export function ProfileLink({
  username,
  isFriend = false,
}: {
  username: string;
  isFriend?: boolean;
}) {
  if (!username.trim()) return <>—</>;
  return (
    <>
      <Link
        to={profilePath(username)}
        className="profile-link"
        onClick={(e) => e.stopPropagation()}
      >
        {username}
      </Link>
      {isFriend && <FriendStar />}
    </>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}

export function WinRateBar({ value }: { value: number }) {
  return (
    <div className="bar" aria-hidden="true">
      <div className="bar-fill" style={{ width: `${Math.round(value * 100)}%` }} />
    </div>
  );
}

const dateFormats = new Map<string, Intl.DateTimeFormat>();

/** Fecha y hora en el formato del idioma elegido. */
export function formatDate(iso: string | Date): string {
  const locale = getLocale();
  let format = dateFormats.get(locale);
  if (!format) {
    format = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
    dateFormats.set(locale, format);
  }
  return format.format(new Date(iso));
}

/** Solo la fecha, sin la hora, en el formato del idioma elegido. */
export function formatDay(iso: string | Date): string {
  return new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium' }).format(new Date(iso));
}

/** Solo la hora, en el formato del idioma elegido. */
export function formatTime(date: Date): string {
  return new Intl.DateTimeFormat(getLocale(), { timeStyle: 'short' }).format(date);
}

/** Convierte una fecha ISO al valor de un <input type="datetime-local">, en hora local. */
export function toLocalInput(iso: string): string {
  const date = new Date(iso);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function fromLocalInput(value: string): string {
  return new Date(value).toISOString();
}
