import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { DeckIcons } from '../../components/DeckIcons';
import { Empty, formatDay, FriendStar, PageHeader, profilePath } from '../../components/ui';
import { addFriend } from '../../data/store';
import { useArchetypes, useGames, usePlayerName, useProfiles } from '../../data/hooks';
import {
  archetypesSeen,
  isFriendProfile,
  isProfileFilter,
  isProfileSort,
  PROFILE_SORTS,
  profileId,
  profileSummary,
  searchProfiles,
  type ProfileFilter,
  type ProfileSort,
} from '@pokehub/domain/profiles';
import { formatPercent } from '@pokehub/domain/stats';
import { useT } from '../../i18n';

/** La lista de perfiles, con buscador: el tuyo primero y luego los demás, por defecto de la última partida a la más antigua. */
export function ProfilesPage() {
  const t = useT();
  const profiles = useProfiles();
  const games = useGames();
  const archetypes = useArchetypes();
  const playerName = usePlayerName();
  const myId = profileId(playerName);
  // La búsqueda, el filtro y el orden van en la dirección, para no perderlos al volver atrás.
  const [params, setParams] = useSearchParams();
  // El texto vive en el estado para escribir sin saltos, y se copia en la dirección.
  const [query, setQuery] = useState(() => params.get('q') ?? '');
  const filterParam = params.get('filtro');
  const filter: ProfileFilter = isProfileFilter(filterParam) ? filterParam : 'all';
  const sortParam = params.get('orden');
  const sort: ProfileSort = isProfileSort(sortParam) ? sortParam : 'recent';
  const archetypeId = params.get('rival') || null;
  const setParam = (key: string, value: string, fallback = '') =>
    setParams(
      (current) => {
        const updated = new URLSearchParams(current);
        if (value === fallback) updated.delete(key);
        else updated.set(key, value);
        return updated;
      },
      { replace: true },
    );

  const all = useMemo(() => {
    if (!profiles || !games) return [];
    return profiles.map((profile) => {
      const isMe = profile.id === myId;
      return { profile, isMe, summary: profileSummary(games, profile.id, isMe) };
    });
  }, [profiles, games, myId]);
  // Los mazos rivales que les has visto a las otras personas, para el filtro.
  const seenArchetypes = useMemo(() => {
    const ids = new Set(
      all.filter((row) => !row.isMe).flatMap((row) => [...archetypesSeen(row.summary)]),
    );
    return (archetypes ?? []).filter((a) => ids.has(a.id));
  }, [all, archetypes]);

  if (!profiles || !games || !archetypes) return null;
  const rows = searchProfiles(all, { query, filter, archetypeId, sort });
  const searching = query.trim() !== '' || archetypeId !== null;
  // Sin buscar, solo salen las personas contra las que has jugado más de una vez (y los amigos).
  const hidden = filter === 'all' && !searching ? all.length - rows.length : 0;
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
              onClick={() => setParam('filtro', value, 'all')}
            >
              {value === 'all' ? t.profiles.filterAll : t.profiles.filterFriends}
            </button>
          ))}
        </div>
        <AddFriend />
      </div>
      <div className="filters profiles-search">
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setParam('q', e.target.value);
          }}
          placeholder={t.profiles.searchPlaceholder}
          aria-label={t.profiles.searchLabel}
        />
        <select
          value={archetypeId ?? ''}
          onChange={(e) => setParam('rival', e.target.value)}
          aria-label={t.profiles.filterArchetype}
        >
          <option value="">{t.profiles.allArchetypes}</option>
          {seenArchetypes.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        <select
          value={sort}
          onChange={(e) => setParam('orden', e.target.value, 'recent')}
          aria-label={t.profiles.sortLabel}
        >
          {PROFILE_SORTS.map((value) => (
            <option key={value} value={value}>
              {t.profiles.sorts[value]}
            </option>
          ))}
        </select>
      </div>
      {rows.length === 0 ? (
        <Empty>
          {searching
            ? t.profiles.noResults
            : filter === 'friends'
              ? t.profiles.noFriends
              : t.profiles.empty}
        </Empty>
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
