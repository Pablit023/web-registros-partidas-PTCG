import { useMemo } from 'react';
import { Link } from 'react-router';
import { DeckIcons } from '../components/DeckIcons';
import { Empty, formatDay, PageHeader, profilePath } from '../components/ui';
import { useArchetypes, useGames, usePlayerName, useProfiles } from '../data/hooks';
import { isListed, profileId, profileSummary } from '../domain/profiles';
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
  const rows = all.filter(({ summary, isMe }) => isListed(summary, isMe));
  const hidden = all.length - rows.length;

  if (!profiles || !games || !archetypes) return null;
  const archetypeById = new Map(archetypes.map((a) => [a.id, a]));

  return (
    <>
      <PageHeader title={t.profiles.title} />
      <p className="muted">{t.profiles.intro}</p>
      {rows.length === 0 ? (
        <Empty>{t.profiles.empty}</Empty>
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
