import { guessDeckIcons } from '@pokehub/domain/pokemonIcons';
import { hasReplay } from '@pokehub/domain/replay';
import { VISIBILITIES } from '@pokehub/domain/social';
import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { Segmented } from '../../components/Segmented';
import { Empty, PageHeader } from '../../components/ui';
import { errorCode } from '../../data/api';
import { useArchetypes, useDecks, useGames, usePlayerName } from '../../data/hooks';
import { savePrivacy, usePeople } from '../../data/people';
import { loadFriendsReplays } from '../../data/replays';
import { useAsync } from '../../data/useAsync';
import { useT } from '../../i18n';
import { ReplayGrid, type ReplayEntry } from './ReplayGrid';

type Whose = 'mine' | 'friends';

/** Las partidas que se pueden ver jugada a jugada: las tuyas y las que comparten tus amigos. */
export function ReplaysPage() {
  const t = useT();
  const [params, setParams] = useSearchParams();
  const whose: Whose = params.get('de') === 'amigos' ? 'friends' : 'mine';
  return (
    <>
      <PageHeader title={t.replay.title}>
        <Segmented<Whose>
          label={t.replay.whose}
          options={[
            { value: 'mine', label: t.replay.mine },
            { value: 'friends', label: t.replay.friends },
          ]}
          value={whose}
          onChange={(value) =>
            setParams(value === 'friends' ? { de: 'amigos' } : {}, { replace: true })
          }
        />
      </PageHeader>
      {whose === 'mine' ? <MyReplays /> : <FriendsReplays />}
    </>
  );
}

function MyReplays() {
  const t = useT();
  const games = useGames();
  const decks = useDecks();
  const archetypes = useArchetypes();
  const playerName = usePlayerName();
  const entries = useMemo(() => {
    if (!games || !decks || !archetypes) return null;
    const archetypeById = new Map(archetypes.map((a) => [a.id, a]));
    const icons = new Map(
      decks.map((deck) => [
        deck.id,
        deck.icons?.length ? deck.icons : guessDeckIcons(deck.cards, archetypes),
      ]),
    );
    return games
      .filter((game) => hasReplay(game.log, playerName))
      .map((game): ReplayEntry => {
        const archetype = game.archetypeId ? archetypeById.get(game.archetypeId) : undefined;
        return {
          to: `/repeticiones/${game.id}`,
          playedAt: game.playedAt,
          result: game.status === 'finished' ? game.result : null,
          deckName: game.deckName,
          deckIcons: (game.deckId && icons.get(game.deckId)) || [],
          opponentDeck: archetype ? { name: archetype.name, icons: archetype.icons ?? [] } : null,
          turns: game.turns,
          who: game.opponentName,
        };
      });
  }, [games, decks, archetypes, playerName]);

  if (!entries) return null;
  return (
    <>
      <ShareMine />
      {entries.length === 0 ? <Empty>{t.replay.noneMine}</Empty> : <ReplayGrid entries={entries} />}
    </>
  );
}

function ShareMine() {
  const t = useT();
  const privacy = usePeople()?.privacy;
  if (!privacy) return null;
  return (
    <section className="card share-row">
      <Segmented
        label={t.replay.shareMine}
        options={VISIBILITIES.map((value) => ({ value, label: t.profile.visibilities[value] }))}
        value={privacy.replays}
        onChange={(replays) => void savePrivacy({ replays })}
      />
      <p className="muted">{t.replay.shareHelp}</p>
    </section>
  );
}

function FriendsReplays() {
  const t = useT();
  const { data, failed, error, retry } = useAsync(loadFriendsReplays);
  if (failed) {
    return (
      <Empty>
        {t.errors[errorCode(error)]} <button onClick={retry}>{t.common.retry}</button>
      </Empty>
    );
  }
  if (!data) return null;
  if (data.length === 0) return <Empty>{t.replay.noneFriends}</Empty>;
  return (
    <ReplayGrid
      entries={data.map((replay) => ({
        ...replay,
        who: replay.owner,
        to: `/repeticiones/${replay.owner}/${replay.id}`,
      }))}
    />
  );
}
