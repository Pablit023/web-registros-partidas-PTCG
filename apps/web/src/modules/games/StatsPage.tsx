import { useState } from 'react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { ScopeSelect } from '../../components/ScopeSelect';
import { WinRateChart } from '../../components/WinRateChart';
import { Empty, formatDay, PageHeader, STREAK_ICONS, Tile, WinRateBar } from '../../components/ui';
import { useArchetypes, useGames } from '../../data/hooks';
import type { Archetype, Game } from '@pokehub/domain/types';
import {
  byArchetype,
  byArchetypeAndTurnOrder,
  byDeck,
  byDeckAndTurnOrder,
  byTurnOrder,
  detectionAccuracy,
  finishedGames,
  firstRate,
  formatPercent,
  LOW_SAMPLE,
  matchupCell,
  matchupMatrix,
  overall,
  streaks,
  type TurnOrderSplit,
  WIN_RATE_WINDOW,
  type WinRate,
} from '@pokehub/domain/stats';
import { type GameScope, gamesInScope, scopeToValue } from '@pokehub/domain/tournaments';
import { useT } from '../../i18n';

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
  const starts = firstRate(games);
  const last10 = finished.slice(0, 10);
  const { current, longestWin } = streaks(games);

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
        <Tile
          label={t.stats.currentStreak}
          value={current ? `${current.length} ${STREAK_ICONS[current.result]}` : '—'}
          detail={current ? t.stats.streakSince(formatDay(current.from)) : t.stats.streakTie}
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
        {starts.known > 0 && (
          <Tile
            label={t.stats.firstRate}
            value={formatPercent(starts.rate)}
            detail={t.stats.firstRateDetail(starts.first, starts.known)}
          />
        )}
        {accuracy.checked > 0 && (
          <Tile
            label={t.stats.detection}
            value={formatPercent(accuracy.correct / accuracy.checked)}
            detail={t.stats.detectionDetail(accuracy.correct, accuracy.checked)}
          />
        )}
      </div>
      <WinRateSection games={games} />
      <MatchupTable games={games} archetypes={archetypes} scope={scope} />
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
        note={starts.unknown > 0 ? t.stats.turnOrderMissing(starts.unknown) : undefined}
      />
      <TurnOrderTable
        title={t.stats.turnOrderByDeck}
        first={t.common.myDeck}
        rows={byDeckAndTurnOrder(games)}
        labelOf={(row) => (row.key === '' ? t.stats.noDeck : row.label)}
      />
      <TurnOrderTable
        title={t.stats.turnOrderByArchetype}
        first={t.common.opponentDeck}
        rows={byArchetypeAndTurnOrder(games, archetypes)}
        labelOf={(row) => (row.key === '' ? t.common.unknown : row.label)}
      />
    </>
  );
}

/** La gráfica del % de victorias en el tiempo, general o de uno de mis mazos. */
function WinRateSection({ games }: { games: Game[] }) {
  const t = useT();
  const decks = byDeck(games);
  const [deckKey, setDeckKey] = useState<string | null>(null);
  // Si el mazo elegido no tiene partidas en este ámbito, se vuelve a la general.
  const chosen = deckKey !== null && decks.some((d) => d.key === deckKey) ? deckKey : null;
  return (
    <section className="card">
      <div className="card-title-row">
        <h2>{t.winRateChart.title}</h2>
        {decks.length > 1 && (
          <select
            value={chosen ?? ''}
            onChange={(e) => setDeckKey(e.target.value === '' ? null : e.target.value)}
            aria-label={t.winRateChart.show}
          >
            <option value="">{t.winRateChart.general}</option>
            {decks.map((deck) => (
              <option key={deck.key} value={deck.key}>
                {deck.key === '' ? t.stats.noDeck : deck.label}
              </option>
            ))}
          </select>
        )}
      </div>
      <p className="muted">{t.winRateChart.hint(WIN_RATE_WINDOW)}</p>
      <WinRateChart games={games} deckKey={chosen ?? undefined} />
    </section>
  );
}

function RateTable({
  title,
  first,
  rates,
  labelOf,
  note,
}: {
  title: string;
  first: string;
  rates: WinRate[];
  labelOf: (rate: WinRate) => string;
  /** Aviso bajo el título; si lo hay, la tarjeta sale aunque no haya filas. */
  note?: string;
}) {
  const t = useT();
  if (rates.length === 0 && !note) return null;
  return (
    <section className="card">
      <h2>{title}</h2>
      {note && <p className="muted">{note}</p>}
      {rates.length > 0 && (
        <div className="table-scroll">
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
        </div>
      )}
    </section>
  );
}

/** «+12 pts», «−5 pts» o «0 pts»: la diferencia entre dos % en puntos. */
function formatPoints(difference: number, points: (n: string) => string): string {
  const n = Math.round(difference * 100);
  return points(n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
}

/** % de victorias yendo primero y yendo segundo con cada mazo (mío o rival). */
function TurnOrderTable({
  title,
  first,
  rows,
  labelOf,
}: {
  title: string;
  first: string;
  rows: TurnOrderSplit[];
  labelOf: (row: TurnOrderSplit) => string;
}) {
  const t = useT();
  if (rows.length === 0) return null;
  const rateCell = (rate: WinRate) => {
    if (rate.games === 0) return <td className="num turn-order-cell muted">—</td>;
    const lowSample = rate.games < LOW_SAMPLE;
    return (
      <td
        className={`num turn-order-cell${lowSample ? ' low-sample' : ''}`}
        title={t.common.games(rate.games)}
      >
        <span className="matchup-percent">
          {formatPercent(rate.winRate)}
          {lowSample && <span aria-hidden="true">*</span>}
        </span>{' '}
        <span className="matchup-record">{record(rate)}</span>
      </td>
    );
  };
  return (
    <section className="card">
      <h2>{title}</h2>
      <p className="muted">{t.stats.turnOrderHint}</p>
      <div className="table-scroll">
        <table className="table">
          <thead>
            <tr>
              <th>{first}</th>
              <th className="num">{t.stats.first}</th>
              <th className="num">{t.stats.second}</th>
              <th className="num">{t.stats.difference}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}>
                <td>{labelOf(row)}</td>
                {rateCell(row.first)}
                {rateCell(row.second)}
                <td
                  className={`num${row.difference === null ? ' muted' : row.difference > 0 ? ' ok' : row.difference < 0 ? ' worse' : ''}`}
                >
                  {row.difference === null ? '—' : formatPoints(row.difference, t.stats.points)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted matchup-note">{t.stats.matchupsLowSample(LOW_SAMPLE)}</p>
    </section>
  );
}

function record(rate: WinRate): string {
  return `${rate.wins}-${rate.losses}-${rate.ties}`;
}

/** Color de fondo según el %: verde por encima del 50 %, rojo por debajo y neutro cerca. */
function cellTone(rate: WinRate): { className: string; style?: CSSProperties } {
  const lowSample = rate.games < LOW_SAMPLE;
  const distance = Math.abs(rate.winRate - 0.5) * 2; // 0 en el 50 %, 1 en el 0 o el 100 %
  const tone = distance < 0.1 ? 'even' : rate.winRate > 0.5 ? 'good' : 'bad';
  const strength = Math.round(12 + distance * 33) * (lowSample ? 0.5 : 1);
  return {
    className: `matchup-cell ${tone}${lowSample ? ' low-sample' : ''}`,
    style: tone === 'even' ? undefined : ({ '--strength': `${strength}%` } as CSSProperties),
  };
}

/** Matriz de enfrentamientos: mis mazos en filas, mazos rivales en columnas. */
function MatchupTable({
  games,
  archetypes,
  scope,
}: {
  games: Game[];
  archetypes: Archetype[];
  scope: GameScope;
}) {
  const t = useT();
  const matrix = matchupMatrix(games, archetypes);
  if (matrix.decks.length === 0) return null;

  const deckLabel = (rate: WinRate) => (rate.key === '' ? t.stats.noDeck : rate.label);
  const rivalLabel = (rate: WinRate) => (rate.key === '' ? t.common.unknown : rate.label);
  const historyLink = (deckKey: string | null, archetypeKey: string | null) => {
    const params = new URLSearchParams({ ambito: scopeToValue(scope) });
    if (deckKey !== null) params.set('mazo', deckKey || 'none');
    if (archetypeKey !== null) params.set('rival', archetypeKey || 'unknown');
    return `/partidas?${params}`;
  };

  const cell = (
    rate: WinRate | undefined,
    deck: string | null,
    rival: string | null,
    names: [string, string],
    total = false,
  ) => {
    if (!rate) {
      return (
        <td className="matchup-cell none" key={rival ?? 'total'}>
          —
        </td>
      );
    }
    const tone = cellTone(rate);
    const lowSample = rate.games < LOW_SAMPLE;
    return (
      <td
        key={rival ?? 'total'}
        className={`${tone.className}${total ? ' total' : ''}`}
        style={tone.style}
      >
        <Link
          to={historyLink(deck, rival)}
          aria-label={t.stats.matchupCell(
            names[0],
            names[1],
            formatPercent(rate.winRate),
            record(rate),
            t.common.games(rate.games),
          )}
          title={t.common.games(rate.games)}
        >
          <span className="matchup-percent">
            {formatPercent(rate.winRate)}
            {lowSample && <span aria-hidden="true">*</span>}
          </span>
          <span className="matchup-record">{record(rate)}</span>
        </Link>
      </td>
    );
  };

  return (
    <section className="card">
      <h2>{t.stats.matchups}</h2>
      <p className="muted">{t.stats.matchupsHint}</p>
      <div className="table-scroll">
        <table className="table matchup">
          <thead>
            <tr>
              <th scope="col">{t.common.myDeck}</th>
              {matrix.archetypes.map((rival) => (
                <th scope="col" key={rival.key}>
                  {rivalLabel(rival)}
                </th>
              ))}
              <th scope="col" className="total">
                {t.stats.total}
              </th>
            </tr>
          </thead>
          <tbody>
            {matrix.decks.map((deck) => (
              <tr key={deck.key}>
                <th scope="row">{deckLabel(deck)}</th>
                {matrix.archetypes.map((rival) =>
                  cell(matchupCell(matrix, deck.key, rival.key), deck.key, rival.key, [
                    deckLabel(deck),
                    rivalLabel(rival),
                  ]),
                )}
                {cell(deck, deck.key, null, [deckLabel(deck), t.stats.total], true)}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">{t.stats.total}</th>
              {matrix.archetypes.map((rival) =>
                cell(rival, null, rival.key, [t.stats.total, rivalLabel(rival)], true),
              )}
              {cell(matrix.total, null, null, [t.stats.total, t.stats.total], true)}
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="muted matchup-note">{t.stats.matchupsLowSample(LOW_SAMPLE)}</p>
    </section>
  );
}
