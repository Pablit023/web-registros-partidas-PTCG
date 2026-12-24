import { useMemo } from 'react';
import { Link, useParams } from 'react-router';
import { DeckIcons } from '../../components/DeckIcons';
import { GamesTable } from '../../components/GamesTable';
import { Empty, formatDay, FriendStar, PageHeader, STREAK_ICONS, Tile } from '../../components/ui';
import { setFriend } from '../../data/store';
import { useArchetypes, useDecks, useGames, usePlayerName, useProfile } from '../../data/hooks';
import { guessDeckIcons } from '@pokehub/domain/pokemonIcons';
import { isFriendProfile, profileId, profileSummary } from '@pokehub/domain/profiles';
import { formatPercent } from '@pokehub/domain/stats';
import { useT } from '../../i18n';

/**
 * La ficha de una persona. En la tuya salen todas tus partidas; en la de otra, las que jugaste contra
 * ella, y el récord y las rachas son los tuyos en ese enfrentamiento.
 */
export function ProfilePage() {
  const t = useT();
  const { usuario } = useParams();
  const id = usuario === undefined ? undefined : profileId(usuario);
  const profile = useProfile(id);
  const games = useGames();
  const archetypes = useArchetypes();
  const decks = useDecks();
  const playerName = usePlayerName();
  const isMe = id === profileId(playerName);

  const summary = useMemo(
    () => (games && id ? profileSummary(games, id, isMe) : null),
    [games, id, isMe],
  );

  if (profile === undefined || !summary || !archetypes || !decks) return null;
  if (profile === null) {
    return (
      <>
        <PageHeader title={t.profiles.title} />
        <Empty>
          {t.profiles.notFound} <Link to="/perfiles">{t.profiles.backToList}</Link>
        </Empty>
      </>
    );
  }

  const { record, streaks, lastDeck } = summary;
  const friend = isFriendProfile(profile, isMe);
  const { current, longestWin } = streaks;

  let lastDeckIcons: string[] = [];
  let lastDeckName: string | undefined;
  if (lastDeck?.kind === 'mine') {
    const deck = lastDeck.deckId ? decks.find((d) => d.id === lastDeck.deckId) : undefined;
    if (deck)
      lastDeckIcons = deck.icons?.length ? deck.icons : guessDeckIcons(deck.cards, archetypes);
    lastDeckName = lastDeck.deckName;
  } else if (lastDeck?.kind === 'opponent') {
    const archetype = archetypes.find((a) => a.id === lastDeck.archetypeId);
    lastDeckIcons = archetype?.icons ?? [];
    lastDeckName = archetype?.name ?? t.common.unknown;
  }

  return (
    <>
      <PageHeader title={profile.username}>
        {isMe && <span className="badge badge-current">{t.profiles.you}</span>}
        {friend && <FriendStar />}
        {!isMe && (
          <button aria-pressed={friend} onClick={() => void setFriend(profile.id, !friend)}>
            {friend ? t.profiles.removeFriend : t.profiles.addToFriends}
          </button>
        )}
        <Link to="/perfiles" className="button">
          {t.profiles.backToList}
        </Link>
      </PageHeader>
      <p className="muted">
        {isMe ? t.profiles.myIntro : t.profiles.theirIntro}{' '}
        {t.profiles.since(formatDay(profile.createdAt))}
      </p>

      <div className="tiles profile-tiles">
        <Tile
          label={isMe ? t.profiles.myLastDeck : t.profiles.theirLastDeck}
          value={
            lastDeckName ? (
              <span className="tile-deck">
                {/* Sin etiqueta: el nombre va al lado, y así no sale dos veces si no hay iconos. */}
                {lastDeckIcons.length > 0 && <DeckIcons icons={lastDeckIcons} label="" />}
                <span>{lastDeckName}</span>
              </span>
            ) : (
              '—'
            )
          }
          detail={lastDeck ? formatDay(lastDeck.playedAt) : t.profiles.noDeck}
        />
        <Tile
          label={isMe ? t.profiles.myRecord : t.profiles.recordVs}
          value={record.games > 0 ? formatPercent(record.winRate) : '—'}
          detail={
            record.games > 0
              ? `${record.wins}-${record.losses}-${record.ties} · ${t.common.games(record.games)}`
              : t.profiles.noFinished
          }
        />
        <Tile
          label={t.stats.currentStreak}
          value={current ? `${current.length} ${STREAK_ICONS[current.result]}` : '—'}
          detail={
            current
              ? t.stats.streakSince(formatDay(current.from))
              : record.games > 0
                ? t.stats.streakTie
                : t.profiles.noFinished
          }
        />
        <Tile
          label={t.stats.bestStreak}
          value={longestWin ? `${longestWin.length} ${STREAK_ICONS.win}` : '—'}
          detail={
            longestWin
              ? t.stats.streakDates(formatDay(longestWin.from), formatDay(longestWin.to))
              : t.stats.noWinStreak
          }
        />
      </div>

      <h2>{t.profiles.gamesTitle}</h2>
      {summary.games.length === 0 ? (
        <Empty>{t.profiles.noGames}</Empty>
      ) : (
        <div className="table-scroll">
          <GamesTable games={summary.games} showTournament />
        </div>
      )}
    </>
  );
}
