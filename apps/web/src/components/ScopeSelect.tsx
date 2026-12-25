import { useTournaments } from '../data/hooks';
import { type GameScope, scopeFromValue, scopeToValue } from '@pokehub/domain/tournaments';
import { useT } from '../i18n';

/** Elige qué partidas mirar: todas, las normales, las de torneo o las de un torneo. */
export function ScopeSelect({
  value,
  onChange,
}: {
  value: GameScope;
  onChange: (scope: GameScope) => void;
}) {
  const t = useT();
  const tournaments = useTournaments();
  return (
    <select
      value={scopeToValue(value)}
      onChange={(e) => onChange(scopeFromValue(e.target.value))}
      aria-label={t.scope.label}
    >
      <option value="casual">{t.scope.casual}</option>
      <option value="tournaments">{t.scope.tournaments}</option>
      <option value="all">{t.scope.all}</option>
      {tournaments && tournaments.length > 0 && (
        <optgroup label={t.scope.group}>
          {tournaments.map((tournament) => (
            <option key={tournament.id} value={scopeToValue({ tournamentId: tournament.id })}>
              {tournament.name}
            </option>
          ))}
        </optgroup>
      )}
    </select>
  );
}
