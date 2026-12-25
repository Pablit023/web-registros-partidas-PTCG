import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Empty, formatDate, fromLocalInput, PageHeader, toLocalInput } from '../../components/ui';
import { finishTournament, resumeTournament, startTournament } from '../../data/store';
import { useActiveTournament, useGames, useTournaments } from '../../data/hooks';
import { formatPercent, overall } from '@pokehub/domain/stats';
import { gamesInScope } from '@pokehub/domain/tournaments';
import { useT } from '../../i18n';

export function TournamentsPage() {
  const t = useT();
  const tournaments = useTournaments();
  const games = useGames();
  const active = useActiveTournament();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [date, setDate] = useState(() => toLocalInput(new Date().toISOString()));

  const records = useMemo(
    () =>
      new Map(
        (tournaments ?? []).map((tournament) => [
          tournament.id,
          overall(gamesInScope(games ?? [], { tournamentId: tournament.id })),
        ]),
      ),
    [tournaments, games],
  );

  if (tournaments === undefined || games === undefined || active === undefined) return null;

  async function create() {
    const id = await startTournament(name.trim(), fromLocalInput(date));
    setName('');
    navigate(`/torneos/${id}`);
  }

  return (
    <>
      <PageHeader title={t.tournaments.title} />
      <div className="split">
        <section className="card">
          <h2>{t.tournaments.yours}</h2>
          {tournaments.length === 0 ? (
            <Empty>{t.tournaments.empty}</Empty>
          ) : (
            <div className="table-scroll">
              <table className="table games">
                <thead>
                  <tr>
                    <th>{t.common.tournament}</th>
                    <th>{t.common.date}</th>
                    <th className="num">{t.tournament.games}</th>
                    <th className="num">{t.common.winsShort}</th>
                    <th className="num">{t.common.winRate}</th>
                    <th>{t.tournaments.status}</th>
                    <th aria-label={t.tournaments.actions} />
                  </tr>
                </thead>
                <tbody>
                  {tournaments.map((tournament) => {
                    const record = records.get(tournament.id);
                    return (
                      <tr
                        key={tournament.id}
                        onClick={() => navigate(`/torneos/${tournament.id}`)}
                        onKeyDown={(e) =>
                          e.key === 'Enter' && navigate(`/torneos/${tournament.id}`)
                        }
                        tabIndex={0}
                      >
                        <td>
                          <strong>{tournament.name}</strong>
                        </td>
                        <td>{formatDate(tournament.startedAt)}</td>
                        <td className="num">{record?.games ?? 0}</td>
                        <td className="num">
                          {record ? `${record.wins}-${record.losses}-${record.ties}` : '0-0-0'}
                        </td>
                        <td className="num">
                          {record && record.games > 0 ? formatPercent(record.winRate) : '—'}
                        </td>
                        <td>
                          {active?.id === tournament.id ? (
                            <span className="badge badge-current">{t.tournaments.active}</span>
                          ) : tournament.finishedAt ? (
                            <span className="muted">{t.common.finished}</span>
                          ) : (
                            <span className="muted">{t.tournaments.unfinished}</span>
                          )}
                        </td>
                        <td onClick={(e) => e.stopPropagation()}>
                          {/* Con `key`, un clic dado justo al cambiar no pasa de un botón al otro. */}
                          {active?.id === tournament.id ? (
                            <button
                              key="finish"
                              onClick={() => void finishTournament(tournament.id)}
                            >
                              {t.tournaments.finish}
                            </button>
                          ) : (
                            <button
                              key="resume"
                              onClick={() => void resumeTournament(tournament.id)}
                            >
                              {t.common.activate}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <div className="split-end">
          <section className="card">
            <h2>{t.tournaments.new}</h2>
            <p className="muted">
              {t.tournaments.help.before}
              <strong>{t.tournaments.help.mode}</strong>
              {t.tournaments.help.after}
            </p>
            <div className="form-grid">
              <label className="field">
                {t.common.name}
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.tournaments.namePlaceholder}
                />
              </label>
              <label className="field">
                {t.common.date}
                <input
                  type="datetime-local"
                  value={date}
                  onChange={(e) => e.target.value && setDate(e.target.value)}
                />
              </label>
            </div>
            <div className="form-actions start">
              <button
                className="primary"
                disabled={name.trim() === ''}
                onClick={() => void create()}
              >
                {t.tournaments.start}
              </button>
              {active && (
                <span className="muted">
                  {t.tournaments.activeNow.before}
                  <Link to={`/torneos/${active.id}`}>{active.name}</Link>
                  {t.tournaments.activeNow.after}
                </span>
              )}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
