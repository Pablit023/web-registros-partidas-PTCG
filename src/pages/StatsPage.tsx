import { useState } from 'react';
import { Link } from 'react-router';
import { ScopeSelect } from '../components/ScopeSelect';
import { Empty, PageHeader, WinRateBar } from '../components/ui';
import { useArchetypes, useGames } from '../data/hooks';
import {
  byArchetype,
  byDeck,
  byTurnOrder,
  detectionAccuracy,
  finishedGames,
  formatPercent,
  overall,
  type WinRate,
} from '../domain/stats';
import { type GameScope, gamesInScope } from '../domain/tournaments';
import { useT } from '../i18n';

export function StatsPage() {
  const t = useT();
  const allGames = useGames();
  const archetypes = useArchetypes();
  // Las partidas de torneo cuentan en las estadísticas: por defecto se ven todas juntas.
  const [scope, setScope] = useState<GameScope>('all');
  if (allGames === undefined || archetypes === undefined) return null;

  const games = gamesInScope(allGames, scope);
  const header = (
    <PageHeader title={t.stats.title}>
      <ScopeSelect value={scope} onChange={setScope} />
    </PageHeader>
  );
  const finished = finishedGames(games);
  if (finished.length === 0) {
    return (
      <>
        {header}
        <Empty>
          {t.stats.empty.before}
          <Link to="/partidas/nueva">{t.stats.empty.link}</Link>.
        </Empty>
      </>
    );
  }

  const total = overall(games);
  const accuracy = detectionAccuracy(games);
  const last10 = finished.slice(0, 10);

  return (
    <>
      {header}
      <div className="tiles">
        <Tile label={t.stats.games} value={String(total.games)} />
        <Tile
          label={t.common.wins}
          value={formatPercent(total.winRate)}
          detail={`${total.wins}-${total.losses}${total.ties ? `-${total.ties}` : ''}`}
        />
        <Tile
          label={t.stats.last10}
          value={`${last10.filter((g) => g.result === 'win').length}-${last10.filter((g) => g.result === 'loss').length}`}
          detail={last10.map((g) => t.stats.resultLetters[g.result ?? 'tie']).join(' ')}
        />
        {accuracy.checked > 0 && (
          <Tile
            label={t.stats.detection}
            value={formatPercent(accuracy.correct / accuracy.checked)}
            detail={t.stats.detectionDetail(accuracy.correct, accuracy.checked)}
          />
        )}
      </div>
      <RateTable
        title={t.stats.byArchetype}
        first={t.common.opponentDeck}
        rates={byArchetype(games, archetypes)}
        labelOf={(rate) => (rate.key === '' ? t.common.unknown : rate.label)}
      />
      <RateTable
        title={t.stats.byDeck}
        first={t.common.myDeck}
        rates={byDeck(games)}
        labelOf={(rate) => (rate.key === '' ? t.stats.noDeck : rate.label)}
      />
      <RateTable
        title={t.stats.byTurnOrder}
        first={t.gamesTable.turnOrder}
        rates={byTurnOrder(games)}
        labelOf={(rate) => (rate.key === 'first' ? t.stats.first : t.stats.second)}
      />
    </>
  );
}

function Tile({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="tile">
      <span className="tile-label">{label}</span>
      <span className="tile-value">{value}</span>
      {detail && <span className="muted">{detail}</span>}
    </div>
  );
}

function RateTable({
  title,
  first,
  rates,
  labelOf,
}: {
  title: string;
  first: string;
  rates: WinRate[];
  labelOf: (rate: WinRate) => string;
}) {
  const t = useT();
  if (rates.length === 0) return null;
  return (
    <section className="card">
      <h2>{title}</h2>
      <table className="table">
        <thead>
          <tr>
            <th>{first}</th>
            <th className="num">{t.stats.games}</th>
            <th className="num">{t.common.winsShort}</th>
            <th className="num">{t.common.winRate}</th>
            <th className="bar-col" aria-hidden="true" />
          </tr>
        </thead>
        <tbody>
          {rates.map((rate) => (
            <tr key={rate.key}>
              <td>{labelOf(rate)}</td>
              <td className="num">{rate.games}</td>
              <td className="num">
                {rate.wins}-{rate.losses}-{rate.ties}
              </td>
              <td className="num">{formatPercent(rate.winRate)}</td>
              <td className="bar-col">
                <WinRateBar value={rate.winRate} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
