import { buildReplay } from '@pokehub/domain/replay';
import type { SharedGame } from '@pokehub/domain/social';
import type { DeckCard, Game } from '@pokehub/domain/types';
import { type ReactNode, useMemo } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { Empty, formatDay, PageHeader, ResultBadge } from '../../components/ui';
import { errorCode } from '../../data/api';
import { useArchetypes, useDecks, useGame, usePlayerName } from '../../data/hooks';
import { loadReplay } from '../../data/replays';
import { useAsync } from '../../data/useAsync';
import { useT } from '../../i18n';
import { ReplayPlayer } from './ReplayPlayer';

/** La repetición de una partida tuya. */
export function MyReplayPage() {
  const t = useT();
  const { id } = useParams();
  const game = useGame(id);
  if (game === undefined) return null;
  if (game === null) return <Missing text={t.replay.notFound} />;
  return <MyReplay key={game.id} game={game} />;
}

function MyReplay({ game }: { game: Game }) {
  const t = useT();
  const playerName = usePlayerName();
  const archetypes = useArchetypes();
  const decks = useDecks();
  if (!archetypes || !decks) return null;
  const rival = archetypes.find((archetype) => archetype.id === game.archetypeId);
  return (
    <Player
      log={game.log}
      playerName={playerName}
      deck={decks.find((deck) => deck.id === game.deckId)?.cards}
      game={{ ...game, opponentDeck: rival ? { name: rival.name, icons: [] } : null }}
    >
      <Link className="button" to={`/partidas/${game.id}`}>
        {t.replay.openGame}
      </Link>
      <Link className="button" to="/repeticiones">
        {t.replay.back}
      </Link>
    </Player>
  );
}

/** La de otra persona, si la comparte. Se llega desde Repeticiones o desde su perfil. */
export function SharedReplayPage() {
  const t = useT();
  const { usuario = '', id = '' } = useParams();
  const { data, failed, error, retry } = useAsync(loadReplay, usuario, id);
  const fromProfile = useLocation().pathname.startsWith('/u/');
  if (failed) {
    const code = errorCode(error);
    if (code === 'not_found' || code === 'invalid_data')
      return <Missing text={t.replay.notFound} />;
    return (
      <Empty>
        {t.errors[code]} <button onClick={retry}>{t.common.retry}</button>
      </Empty>
    );
  }
  if (!data) return null;
  return (
    <Player log={data.log} playerName={data.owner} game={data}>
      <Link className="button" to={`/u/${data.owner}`}>
        {data.owner}
      </Link>
      {!fromProfile && (
        <Link className="button" to="/repeticiones?de=amigos">
          {t.replay.back}
        </Link>
      )}
    </Player>
  );
}

function Player({
  log,
  playerName,
  deck,
  game,
  children,
}: {
  log: string;
  playerName: string;
  deck?: DeckCard[];
  game: Pick<SharedGame, 'deckName' | 'opponentDeck' | 'playedAt' | 'result'>;
  children: ReactNode;
}) {
  const t = useT();
  const replay = useMemo(() => buildReplay(log, playerName), [log, playerName]);
  const decks = [game.deckName, game.opponentDeck?.name ?? t.common.unknown].filter(Boolean);
  return (
    <>
      <PageHeader title={decks.join(' vs ')}>
        <span className="muted">{formatDay(game.playedAt)}</span>
        <ResultBadge result={game.result} />
        {children}
      </PageHeader>
      {replay ? <ReplayPlayer replay={replay} deck={deck} /> : <Empty>{t.replay.unreadable}</Empty>}
    </>
  );
}

function Missing({ text }: { text: string }) {
  const t = useT();
  return (
    <>
      <PageHeader title={t.replay.gameTitle} />
      <Empty>
        {text} <Link to="/repeticiones">{t.replay.back}</Link>
      </Empty>
    </>
  );
}
