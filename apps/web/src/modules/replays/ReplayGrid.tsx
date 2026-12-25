import type { SharedGame } from '@pokehub/domain/social';
import { Link } from 'react-router';
import { DeckIcons } from '../../components/DeckIcons';
import { formatDay, ResultBadge } from '../../components/ui';
import { useT } from '../../i18n';

export interface ReplayEntry extends Omit<SharedGame, 'wentFirst'> {
  to: string;
  /** El rival en las tuyas, o de quién es en las de otra persona. */
  who: string;
}

export function ReplayGrid({ entries }: { entries: ReplayEntry[] }) {
  const t = useT();
  return (
    <ul className="replay-grid">
      {entries.map((entry) => (
        <li key={entry.to}>
          <Link to={entry.to} className="card replay-entry">
            <span className="replay-entry-head">
              <ResultBadge result={entry.result} />
              <span className="muted">
                {formatDay(entry.playedAt)}
                {entry.turns !== null && ` · ${t.replay.turns(entry.turns)}`}
              </span>
            </span>
            <span className="replay-entry-decks">
              <DeckIcons icons={entry.deckIcons} label={entry.deckName} />
              <span className="muted">vs</span>
              <DeckIcons
                icons={entry.opponentDeck?.icons ?? []}
                label={entry.opponentDeck?.name ?? t.common.unknown}
              />
            </span>
            <span className="replay-entry-foot">
              <span>{entry.who}</span>
              <span className="replay-entry-watch">▶︎ {t.replay.watch}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
