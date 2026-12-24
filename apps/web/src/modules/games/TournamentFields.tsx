import { useTournaments } from '../../data/hooks';
import { useT } from '../../i18n';

/** Torneo y ronda de una partida. Sin torneo, es una partida normal. */
export function TournamentFields({
  tournamentId,
  round,
  onChange,
}: {
  tournamentId: string | null;
  round: number | null;
  onChange: (changes: { tournamentId: string | null; round: number | null }) => void;
}) {
  const t = useT();
  const tournaments = useTournaments();
  return (
    <>
      <label className="field">
        {t.common.tournament}
        <select
          value={tournamentId ?? ''}
          onChange={(e) =>
            onChange({ tournamentId: e.target.value || null, round: e.target.value ? round : null })
          }
        >
          <option value="">{t.tournamentFields.none}</option>
          {tournaments?.map((tournament) => (
            <option key={tournament.id} value={tournament.id}>
              {tournament.name}
              {tournament.finishedAt ? t.tournamentFields.finished : ''}
            </option>
          ))}
        </select>
      </label>
      {tournamentId && (
        <label className="field">
          {t.common.round}
          <input
            type="number"
            min={1}
            value={round ?? ''}
            onChange={(e) =>
              onChange({
                tournamentId,
                round: e.target.value === '' ? null : Math.max(1, Number(e.target.value)),
              })
            }
          />
        </label>
      )}
    </>
  );
}
