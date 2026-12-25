import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  useArchetypes,
  useDecks,
  useFriendIds,
  usePlayerName,
  useTournaments,
} from '../data/hooks';
import { hasReplay } from '@pokehub/domain/replay';
import { profileId } from '@pokehub/domain/profiles';
import { guessDeckIcons } from '@pokehub/domain/pokemonIcons';
import { PRIZE_COUNT } from '@pokehub/domain/prizes';
import type { Game } from '@pokehub/domain/types';
import { useT } from '../i18n';
import { DeckIcons } from './DeckIcons';
import { formatDate, ProfileLink, ResultBadge } from './ui';

/**
 * La tabla de partidas del historial: cada fila abre la partida. `showTournament` añade una columna
 * con el torneo y la ronda; `showRound`, solo la ronda (para la página de un torneo).
 */
export function GamesTable({
  games,
  showTournament = false,
  showRound = false,
}: {
  games: Game[];
  showTournament?: boolean;
  showRound?: boolean;
}) {
  const t = useT();
  const navigate = useNavigate();
  const archetypes = useArchetypes();
  const decks = useDecks();
  const tournaments = useTournaments();
  const friendIds = useFriendIds();
  const playerName = usePlayerName();
  const tournamentNames = useMemo(
    () => new Map(tournaments?.map((t) => [t.id, t.name])),
    [tournaments],
  );

  const archetypeById = useMemo(() => new Map(archetypes?.map((a) => [a.id, a])), [archetypes]);
  const deckIcons = useMemo(
    () =>
      new Map(
        decks?.map((deck) => [
          deck.id,
          deck.icons?.length ? deck.icons : guessDeckIcons(deck.cards, archetypes ?? []),
        ]),
      ),
    [decks, archetypes],
  );

  return (
    <div className="table-scroll">
      <table className="table games">
        <thead>
          <tr>
            {showRound && <th>{t.common.round}</th>}
            <th>{t.common.date}</th>
            <th>{t.gamesTable.result}</th>
            <th>{t.common.myDeck}</th>
            <th>{t.common.opponentDeck}</th>
            <th>{t.gamesTable.opponent}</th>
            <th>{t.gamesTable.turnOrder}</th>
            <th>{t.common.turns}</th>
            <th>{t.gamesTable.prizes}</th>
            {showTournament && <th>{t.common.tournament}</th>}
            <th>{t.replay.gameTitle}</th>
          </tr>
        </thead>
        <tbody>
          {games.map((game) => {
            const archetype = game.archetypeId ? archetypeById.get(game.archetypeId) : undefined;
            return (
              <tr
                key={game.id}
                onClick={() => navigate(`/partidas/${game.id}`)}
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && navigate(`/partidas/${game.id}`)}
              >
                {showRound && <td>{game.round ?? '—'}</td>}
                <td>{formatDate(game.playedAt)}</td>
                <td>
                  <ResultBadge result={game.status === 'finished' ? game.result : null} />
                </td>
                <td>
                  <DeckIcons
                    icons={(game.deckId && deckIcons.get(game.deckId)) || []}
                    label={game.deckName}
                  />
                </td>
                <td>
                  <DeckIcons
                    icons={archetype?.icons ?? []}
                    label={archetype?.name ?? t.common.unknown}
                  />
                </td>
                <td>
                  <ProfileLink
                    username={game.opponentName}
                    isFriend={friendIds.has(profileId(game.opponentName))}
                  />
                </td>
                <td>
                  {game.wentFirst === null
                    ? '—'
                    : game.wentFirst
                      ? t.gamesTable.first
                      : t.gamesTable.second}
                </td>
                <td>{game.turns ?? '—'}</td>
                <td>
                  {game.prizes.length > 0
                    ? `${game.prizes.filter((p) => p.taken).length}/${PRIZE_COUNT}`
                    : '—'}
                </td>
                {showTournament && (
                  <td>
                    {game.tournamentId
                      ? `${tournamentNames.get(game.tournamentId) ?? t.common.tournament}${game.round ? ` · ${t.gamesTable.roundShort(game.round)}` : ''}`
                      : '—'}
                  </td>
                )}
                <td>
                  {hasReplay(game.log, playerName) ? (
                    <Link
                      className="profile-link"
                      to={`/repeticiones/${game.id}`}
                      aria-label={t.replay.watch}
                      title={t.replay.watch}
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => e.stopPropagation()}
                    >
                      ▶︎
                    </Link>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
