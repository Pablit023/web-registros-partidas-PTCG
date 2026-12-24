import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { DeckIcons } from '../../components/DeckIcons';
import { GamesTable } from '../../components/GamesTable';
import { imageFileName, shareOrDownload } from '../../canvas';
import { renderTournamentImage } from './tournamentImage';
import {
  Empty,
  formatDate,
  formatDay,
  PageHeader,
  ProfileLink,
  ResultBadge,
} from '../../components/ui';
import {
  deleteTournament,
  finishTournament,
  resumeTournament,
  updateTournament,
} from '../../data/store';
import {
  useActiveTournament,
  useArchetypes,
  useDecks,
  useGames,
  useTournament,
} from '../../data/hooks';
import { guessDeckIcons } from '@pokehub/domain/pokemonIcons';
import { formatPercent, overall } from '@pokehub/domain/stats';
import { formatRecord, gamesInScope, tournamentSummary } from '@pokehub/domain/tournaments';
import type { Game, Tournament } from '@pokehub/domain/types';
import { getMessages, useT } from '../../i18n';

export function TournamentPage() {
  const t = useT();
  const { id } = useParams();
  const tournament = useTournament(id);
  if (tournament === undefined) return null;
  if (tournament === null) {
    return (
      <>
        <PageHeader title={t.tournament.title} />
        <Empty>
          {t.tournament.notFound} <Link to="/torneos">{t.tournament.back}</Link>
        </Empty>
      </>
    );
  }
  return <TournamentDetail key={tournament.id} tournament={tournament} />;
}

function TournamentDetail({ tournament }: { tournament: Tournament }) {
  const t = useT();
  const games = useGames();
  const active = useActiveTournament();
  const navigate = useNavigate();
  const [name, setName] = useState(tournament.name);
  const [notes, setNotes] = useState(tournament.notes);
  const [placement, setPlacement] = useState(placementText(tournament.placement));
  const isActive = active?.id === tournament.id;
  // Un torneo terminado no enseña el formulario de nombre y notas hasta pulsar "Editar".
  const finished = Boolean(tournament.finishedAt) && !isActive;
  const [editing, setEditing] = useState(false);
  const showForm = !finished || editing;

  if (games === undefined) return null;
  const own = gamesInScope(games, { tournamentId: tournament.id }).sort(
    (a, b) => (a.round ?? 0) - (b.round ?? 0) || a.playedAt.localeCompare(b.playedAt),
  );
  const record = overall(own);
  const dirty =
    name !== tournament.name ||
    notes !== tournament.notes ||
    placement !== placementText(tournament.placement);

  async function remove() {
    if (!window.confirm(getMessages().tournament.confirmDelete(tournament.name, own.length)))
      return;
    await deleteTournament(tournament.id);
    navigate('/torneos');
  }

  return (
    <>
      <PageHeader title={tournament.name}>
        {isActive ? (
          <span className="badge badge-current">{t.tournament.active}</span>
        ) : (
          tournament.finishedAt && <span className="muted">{t.common.finished}</span>
        )}
        {finished && (
          <button
            aria-pressed={editing}
            onClick={() => {
              // Al cerrar sin guardar se descartan los cambios.
              setName(tournament.name);
              setNotes(tournament.notes);
              setPlacement(placementText(tournament.placement));
              setEditing(!editing);
            }}
          >
            {editing ? t.tournament.closeEdit : t.common.edit}
          </button>
        )}
        <button className="danger" onClick={() => void remove()}>
          {t.common.delete}
        </button>
        {isActive ? (
          <button onClick={() => void finishTournament(tournament.id)}>
            {t.tournament.finish}
          </button>
        ) : (
          <button onClick={() => void resumeTournament(tournament.id)}>{t.common.activate}</button>
        )}
        {isActive && (
          <Link className="button primary" to="/partidas/nueva">
            {t.common.newGame}
          </Link>
        )}
      </PageHeader>

      <div className="tiles">
        <div className="tile">
          <span className="tile-label">{t.tournament.result}</span>
          <span className="tile-value">
            {record.wins}-{record.losses}
            {record.ties > 0 ? `-${record.ties}` : ''}
          </span>
          <span className="muted">{formatDate(tournament.startedAt)}</span>
        </div>
        <div className="tile">
          <span className="tile-label">{t.common.wins}</span>
          <span className="tile-value">
            {record.games > 0 ? formatPercent(record.winRate) : '—'}
          </span>
          <span className="muted">{t.common.games(own.length)}</span>
        </div>
        {tournament.placement != null && (
          <div className="tile">
            <span className="tile-label">{t.tournament.placement}</span>
            <span className="tile-value">{t.tournament.placementValue(tournament.placement)}</span>
          </div>
        )}
      </div>

      {own.length > 0 && <SummaryCard tournament={tournament} games={own} />}

      <section className="card">
        <h2>{t.tournament.games}</h2>
        {own.length === 0 ? (
          <Empty>
            {t.tournament.noGames}{' '}
            {isActive ? t.tournament.noGamesActive : t.tournament.noGamesInactive}
          </Empty>
        ) : (
          <div className="table-scroll">
            <GamesTable games={own} showRound />
          </div>
        )}
      </section>

      {!showForm && tournament.notes.trim() !== '' && (
        <section className="card">
          <h2>{t.common.notes}</h2>
          <p className="notes">{tournament.notes}</p>
        </section>
      )}

      {showForm && (
        <section className="card">
          <label className="field">
            {t.common.name}
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="field">
            {t.tournament.placement}
            <input
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              value={placement}
              onChange={(e) => setPlacement(e.target.value)}
              placeholder={t.tournament.placementPlaceholder}
            />
          </label>
          <label className="field">
            {t.common.notes}
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.tournament.notesPlaceholder}
            />
          </label>
          <div className="form-actions">
            <span />
            <button
              className="primary"
              disabled={!dirty}
              onClick={() =>
                void updateTournament(tournament.id, {
                  name: name.trim() || tournament.name,
                  notes,
                  placement: parsePlacement(placement),
                }).then(() => setEditing(false))
              }
            >
              {t.common.save}
            </button>
          </div>
        </section>
      )}
    </>
  );
}

function placementText(placement: number | null | undefined): string {
  return placement == null ? '' : String(placement);
}

/** El puesto escrito, o null si está vacío o no es un número entero positivo. */
function parsePlacement(text: string): number | null {
  const value = Number(text.trim());
  return text.trim() !== '' && Number.isInteger(value) && value > 0 ? value : null;
}

/** Resumen del torneo por rondas, con el botón para compartirlo como imagen. */
function SummaryCard({ tournament, games }: { tournament: Tournament; games: Game[] }) {
  const t = useT();
  const archetypes = useArchetypes();
  const decks = useDecks();
  const [hideNames, setHideNames] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<'shared' | 'downloaded' | 'error' | null>(null);
  if (archetypes === undefined || decks === undefined) return null;

  const summary = tournamentSummary(games, archetypes);
  // Los iconos de mi mazo: los del mazo guardado con el que más jugué en el torneo.
  const deckIds = games.map((g) => g.deckId).filter((id): id is string => !!id);
  const mainDeck = decks.find((deck) => deck.id === mostCommon(deckIds));
  const myDeckIcons = mainDeck
    ? mainDeck.icons?.length
      ? mainDeck.icons
      : guessDeckIcons(mainDeck.cards, archetypes)
    : [];
  const roundLabel = (round: number | null, index: number) =>
    t.gamesTable.roundShort(round ?? index);
  const dates =
    tournament.finishedAt && formatDay(tournament.finishedAt) !== formatDay(tournament.startedAt)
      ? `${formatDay(tournament.startedAt)} – ${formatDay(tournament.finishedAt)}`
      : formatDay(tournament.startedAt);

  async function share() {
    setBusy(true);
    setStatus(null);
    try {
      const blob = await renderTournamentImage({
        summary,
        myDeckIcons,
        hideNames,
        texts: {
          brand: t.nav.brand,
          name: tournament.name,
          date: dates,
          placement:
            tournament.placement != null ? t.tournament.placementLong(tournament.placement) : null,
          roundRecordLabel: t.tournament.roundRecord,
          gameRecord: t.tournament.gameRecord(formatRecord(summary.gameRecord)),
          myDeckLabel: t.common.myDeck,
          unknownDeck: t.common.unknown,
          noOpponent: '—',
          pending: t.results.pending,
          roundLabel,
          hiddenName: t.tournament.hiddenName,
        },
      });
      const done = await shareOrDownload(
        blob,
        imageFileName(tournament.name, 'torneo'),
        tournament.name,
      );
      setStatus(done === 'cancelled' ? null : done);
    } catch {
      setStatus('error');
    }
    setBusy(false);
  }

  return (
    <section className="card">
      <h2>{t.tournament.summary}</h2>
      <p className="tournament-record">
        <strong>{formatRecord(summary.roundRecord)}</strong> {t.tournament.roundRecord}
        <span className="muted">
          {' '}
          · {t.tournament.gameRecord(formatRecord(summary.gameRecord))}
        </span>
      </p>
      {summary.decks.length > 0 && (
        <p>
          <span className="muted">{t.common.myDeck}: </span>
          {summary.decks.join(', ')}
        </p>
      )}
      <div className="table-scroll">
        <table className="table">
          <thead>
            <tr>
              <th>{t.common.round}</th>
              <th>{t.gamesTable.opponent}</th>
              <th>{t.common.opponentDeck}</th>
              <th className="num">{t.gamesTable.result}</th>
            </tr>
          </thead>
          <tbody>
            {summary.rounds.map((round, i) => (
              <tr key={`${round.round ?? 'x'}-${i}`}>
                <td>{roundLabel(round.round, i + 1)}</td>
                <td>
                  <ProfileLink username={round.opponentName} />
                </td>
                <td>
                  {round.archetype ? (
                    <DeckIcons icons={round.archetype.icons ?? []} label={round.archetype.name} />
                  ) : (
                    <span className="muted">{t.common.unknown}</span>
                  )}
                </td>
                <td className="num round-result">
                  {round.result ? (
                    <span className={`badge badge-${round.result}`} title={t.results[round.result]}>
                      <span className="sr-only">{t.results[round.result]} </span>
                      {formatRecord(round.games)}
                    </span>
                  ) : (
                    <ResultBadge result={null} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="form-actions share-summary">
        <label className="check">
          <input
            type="checkbox"
            checked={hideNames}
            onChange={(e) => setHideNames(e.target.checked)}
          />
          {t.tournament.hideNames}
        </label>
        <button className="primary" disabled={busy} onClick={() => void share()}>
          {busy ? t.tournament.sharing : t.tournament.share}
        </button>
      </div>
      {status && (
        <p className={status === 'error' ? 'warning' : 'ok'} role="status">
          {status === 'shared'
            ? t.tournament.shared
            : status === 'downloaded'
              ? t.tournament.downloaded
              : t.tournament.shareError}
        </p>
      )}
    </section>
  );
}

function mostCommon(items: string[]): string | undefined {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
}
