import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { DeckIcons } from '../components/DeckIcons';
import { Empty, formatDay, FriendStar, PageHeader, profilePath } from '../components/ui';
import { addFriend } from '../data/db';
import { useArchetypes, useGames, usePlayerName, useProfiles } from '../data/hooks';
import {
  isFriendProfile,
  isProfileFilter,
  profileId,
  profileSummary,
  visibleProfiles,
  type ProfileFilter,
} from '../domain/profiles';
import { formatPercent } from '../domain/stats';
import { useT } from '../i18n';

/** La lista de perfiles: el tuyo primero y luego los demás, de la última partida a la más antigua. */
export function ProfilesPage() {
  const t = useT();
  const profiles = useProfiles();
  const games = useGames();
  const archetypes = useArchetypes();
  const playerName = usePlayerName();
  const myId = profileId(playerName);
  const [params, setParams] = useSearchParams();
  const filterParam = params.get('filtro');
  const filter: ProfileFilter = isProfileFilter(filterParam) ? filterParam : 'all';
  const setFilter = (next: ProfileFilter) =>
    setParams(
      (current) => {
        const updated = new URLSearchParams(current);
        if (next === 'all') updated.delete('filtro');
        else updated.set('filtro', next);
        return updated;
      },
      { replace: true },
    );

  // Solo salen las personas contra las que has jugado más de una vez; su ficha sigue existiendo.
  const all = useMemo(() => {
    if (!profiles || !games) return [];
    return profiles
      .map((profile) => {
        const isMe = profile.id === myId;
        return { profile, isMe, summary: profileSummary(games, profile.id, isMe) };
      })
      .sort(
        (a, b) =>
          Number(b.isMe) - Number(a.isMe) ||
          (b.summary.lastPlayedAt ?? '').localeCompare(a.summary.lastPlayedAt ?? '') ||
          a.profile.username.localeCompare(b.profile.username),
      );
  }, [profiles, games, myId]);
  const rows = visibleProfiles(all, filter);
  const hidden = filter === 'all' ? all.length - rows.length : 0;

  if (!profiles || !games || !archetypes) return null;
  const archetypeById = new Map(archetypes.map((a) => [a.id, a]));

  return (
    <>
      <PageHeader title={t.profiles.title} />
      <p className="muted">{t.profiles.intro}</p>
      <div className="profiles-toolbar">
        <div className="segmented" role="radiogroup" aria-label={t.profiles.filterLabel}>
          {(['all', 'friends'] as const).map((value) => (
            <button
              key={value}
              role="radio"
              aria-checked={filter === value}
              type="button"
              className={filter === value ? 'sel-accent' : undefined}
              onClick={() => setFilter(value)}
            >
              {value === 'all' ? t.profiles.filterAll : t.profiles.filterFriends}
            </button>
          ))}
        </div>
        <AddFriend />
      </div>
      {rows.length === 0 ? (
        <Empty>{filter === 'friends' ? t.profiles.noFriends : t.profiles.empty}</Empty>
      ) : (
        <section className="card">
          <div className="table-scroll">
            <table className="table profiles">
              <thead>
                <tr>
                  <th>{t.profiles.username}</th>
                  <th className="num">{t.profiles.games}</th>
                  <th className="num">{t.common.winsShort}</th>
                  <th className="num">{t.common.winRate}</th>
                  <th>{t.profiles.lastDeck}</th>
                  <th>{t.profiles.lastGame}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ profile, isMe, summary }) => {
                  const { record, lastDeck } = summary;
                  const archetype =
                    lastDeck?.kind === 'opponent' ? archetypeById.get(lastDeck.archetypeId) : null;
                  return (
                    <tr key={profile.id}>
                      <td>
                        <Link to={profilePath(profile.username)} className="profile-link">
                          {profile.username}
                        </Link>
                        {isMe && <span className="badge badge-current">{t.profiles.you}</span>}
                        {isFriendProfile(profile, isMe) && <FriendStar />}
                      </td>
                      <td className="num">{summary.games.length}</td>
                      <td className="num">
                        {record.games > 0 ? `${record.wins}-${record.losses}-${record.ties}` : '—'}
                      </td>
                      <td className="num">
                        {record.games > 0 ? formatPercent(record.winRate) : '—'}
                      </td>
                      <td>
                        {lastDeck?.kind === 'mine' ? (
                          lastDeck.deckName
                        ) : archetype ? (
                          <DeckIcons icons={archetype.icons ?? []} label={archetype.name} />
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>{summary.lastPlayedAt ? formatDay(summary.lastPlayedAt) : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {hidden > 0 && <p className="muted">{t.profiles.hidden(hidden)}</p>}
    </>
  );
}

/** Añade un amigo escribiendo su nombre de TCG Live, aunque aún no hayas jugado contra él. */
function AddFriend() {
  const t = useT();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [error, setError] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const id = await addFriend(name);
    if (id === null) {
      setError(true);
      return;
    }
    navigate(`/perfiles/${encodeURIComponent(id)}`);
  }

  return (
    <form className="add-friend" onSubmit={(e) => void submit(e)}>
      <input
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          setError(false);
        }}
        placeholder={t.profiles.addFriendPlaceholder}
        aria-label={t.profiles.addFriendLabel}
        aria-invalid={error}
      />
      <button type="submit" disabled={name.trim() === ''}>
        {t.profiles.addFriend}
      </button>
      {error && (
        <span className="warning" role="alert">
          {t.profiles.addFriendError}
        </span>
      )}
    </form>
  );
}
