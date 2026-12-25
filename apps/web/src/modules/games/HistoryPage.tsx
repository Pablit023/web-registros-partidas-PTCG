import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { GamesTable } from '../../components/GamesTable';
import { ScopeSelect } from '../../components/ScopeSelect';
import { Empty, PageHeader } from '../../components/ui';
import { useArchetypes, useGames } from '../../data/hooks';
import { deckKeyOf, formatPercent, overall } from '@pokehub/domain/stats';
import { type GameScope, gamesInScope, scopeFromValue } from '@pokehub/domain/tournaments';
import type { GameResult } from '@pokehub/domain/types';
import { useT } from '../../i18n';

type ResultFilter = 'all' | GameResult | 'in_progress';

export function HistoryPage() {
  const t = useT();
  const games = useGames();
  const archetypes = useArchetypes();
  // Desde la matriz de enfrentamientos se llega con el mazo, el rival y el ámbito en la dirección.
  const [params] = useSearchParams();
  const [resultFilter, setResultFilter] = useState<ResultFilter>('all');
  const [deckFilter, setDeckFilter] = useState(params.get('mazo') ?? '');
  const [archetypeFilter, setArchetypeFilter] = useState(params.get('rival') ?? '');
  const [search, setSearch] = useState('');
  // Las partidas de torneo van aparte: por defecto se ven las normales.
  const [scope, setScope] = useState<GameScope>(() => {
    const value = params.get('ambito');
    return value ? scopeFromValue(value) : 'casual';
  });
  const knownArchetypes = useMemo(() => new Set(archetypes?.map((a) => a.id)), [archetypes]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return gamesInScope(games ?? [], scope).filter((game) => {
      if (resultFilter === 'in_progress' && game.status !== 'in_progress') return false;
      if (resultFilter !== 'all' && resultFilter !== 'in_progress' && game.result !== resultFilter)
        return false;
      if (deckFilter && (deckKeyOf(game)[0] || 'none') !== deckFilter) return false;
      // «Desconocido»: sin mazo rival, o con uno que ya no está en la lista (como en Estadísticas).
      if (
        archetypeFilter === 'unknown' &&
        game.archetypeId !== null &&
        knownArchetypes.has(game.archetypeId)
      )
        return false;
      if (archetypeFilter && archetypeFilter !== 'unknown' && game.archetypeId !== archetypeFilter)
        return false;
      if (
        query &&
        ![game.opponentName, game.deckName, game.notes].some((t) => t.toLowerCase().includes(query))
      )
        return false;
      return true;
    });
  }, [games, scope, resultFilter, deckFilter, archetypeFilter, knownArchetypes, search]);

  if (games === undefined) return null;
  const total = overall(filtered);
  // Mis mazos con alguna partida, cada uno una vez.
  const decks = new Map(games.map((game) => deckKeyOf(game)));

  return (
    <>
      <PageHeader title={t.history.title}>
        <Link className="button primary" to="/partidas/nueva">
          {t.common.newGame}
        </Link>
      </PageHeader>

      {games.length === 0 ? (
        <Empty>
          {t.history.empty.before}
          <Link to="/mazos">{t.history.empty.link}</Link>
          {t.history.empty.after}
        </Empty>
      ) : (
        <>
          <div className="filters">
            <ScopeSelect value={scope} onChange={setScope} />
            <select
              value={resultFilter}
              onChange={(e) => setResultFilter(e.target.value as ResultFilter)}
              aria-label={t.history.filterResult}
            >
              <option value="all">{t.history.allResults}</option>
              <option value="win">{t.history.wins}</option>
              <option value="loss">{t.history.losses}</option>
              <option value="tie">{t.history.ties}</option>
              <option value="in_progress">{t.history.inProgress}</option>
            </select>
            <select
              value={deckFilter}
              onChange={(e) => setDeckFilter(e.target.value)}
              aria-label={t.history.filterDeck}
            >
              <option value="">{t.history.allDecks}</option>
              {[...decks].map(([key, label]) => (
                <option key={key} value={key || 'none'}>
                  {key === '' ? t.stats.noDeck : label}
                </option>
              ))}
            </select>
            <select
              value={archetypeFilter}
              onChange={(e) => setArchetypeFilter(e.target.value)}
              aria-label={t.history.filterArchetype}
            >
              <option value="">{t.history.allArchetypes}</option>
              <option value="unknown">{t.common.unknown}</option>
              {archetypes?.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            <input
              type="search"
              placeholder={t.history.search}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <span className="muted">
              {t.common.games(filtered.length)} · {total.wins}-{total.losses}
              {total.ties > 0 ? `-${total.ties}` : ''}
              {total.games > 0 && t.history.winsSuffix(formatPercent(total.winRate))}
            </span>
          </div>

          <GamesTable games={filtered} showTournament={scope !== 'casual'} />
          {filtered.length === 0 && <Empty>{t.history.noMatches}</Empty>}
        </>
      )}
    </>
  );
}
