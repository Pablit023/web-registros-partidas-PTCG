import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { PRIZE_COUNT, PrizePicker } from './PrizePicker';
import { TournamentFields } from './TournamentFields';
import { Empty, PageHeader, ResultPicker } from '../../components/ui';
import { newId } from '../../data/db';
import { saveGame } from '../../data/store';
import {
  useActiveTournament,
  useArchetypes,
  useCurrentDeck,
  useDecks,
  useGames,
} from '../../data/hooks';
import { nextRound } from '@pokehub/domain/tournaments';
import type { GameResult, PrizeCard } from '@pokehub/domain/types';
import { playSound, soundForSavedGame } from '../../sound';
import { useT } from '../../i18n';

/** Lo que se apunta a mano en una partida de torneo, que en físico no tiene log. */
interface QuickEntry {
  archetypeId: string | null;
  result: GameResult | null;
  wentFirst: boolean | null;
  opponentName: string;
  notes: string;
}

const EMPTY_ENTRY: QuickEntry = {
  archetypeId: null,
  result: null,
  wentFirst: null,
  opponentName: '',
  notes: '',
};

export function NewGamePage() {
  const t = useT();
  const decks = useDecks();
  const currentDeck = useCurrentDeck();
  const archetypes = useArchetypes();
  const navigate = useNavigate();
  const [chosenDeckId, setChosenDeckId] = useState<string | null>(null);
  const [prizes, setPrizes] = useState<PrizeCard[]>([]);
  const [entry, setEntry] = useState<QuickEntry>(EMPTY_ENTRY);
  const games = useGames();
  const activeTournament = useActiveTournament();
  // undefined = lo que toque por defecto: el torneo activo y su ronda siguiente.
  const [tournamentChoice, setTournamentChoice] = useState<string | null | undefined>(undefined);
  const [roundChoice, setRoundChoice] = useState<number | null | undefined>(undefined);

  if (
    decks === undefined ||
    currentDeck === undefined ||
    games === undefined ||
    activeTournament === undefined
  )
    return null;
  if (decks.length === 0) {
    return (
      <>
        <PageHeader title={t.newGame.title} />
        <Empty>
          {t.newGame.noDecks.before}
          <Link to="/mazos">{t.newGame.noDecks.link}</Link>
          {t.newGame.noDecks.after}
        </Empty>
      </>
    );
  }

  const deckId = chosenDeckId ?? currentDeck?.id ?? decks[0]?.id ?? '';
  const deck = decks.find((d) => d.id === deckId);
  const tournamentId =
    tournamentChoice === undefined ? (activeTournament?.id ?? null) : tournamentChoice;
  const round = tournamentId
    ? roundChoice === undefined
      ? nextRound(games, tournamentId)
      : roundChoice
    : null;
  // En un torneo se apunta el resultado aquí mismo; fuera de torneo, la partida se juega primero.
  const quick = tournamentId !== null;
  const finished = quick && entry.result !== null;

  async function save() {
    if (!deck) return;
    const id = newId();
    await saveGame({
      id,
      playedAt: new Date().toISOString(),
      status: finished ? 'finished' : 'in_progress',
      deckId: deck.id,
      deckName: deck.name,
      prizes,
      result: quick ? entry.result : null,
      opponentName: quick ? entry.opponentName.trim() : '',
      archetypeId: quick ? entry.archetypeId : null,
      detectedArchetypeId: null,
      wentFirst: quick ? entry.wentFirst : null,
      turns: null,
      winReason: '',
      notes: quick ? entry.notes : '',
      log: '',
      opponentCards: [],
      tournamentId,
      round,
    });
    playSound(soundForSavedGame(finished ? entry.result : null));
    if (finished && tournamentId) {
      // Lista para la siguiente: vuelve al torneo, donde se ve la partida recién apuntada.
      navigate(`/torneos/${tournamentId}`);
    } else {
      navigate(`/partidas/${id}`);
    }
  }

  const prizePicker = deck && (
    <PrizePicker cards={deck.cards} prizes={prizes} onChange={setPrizes} />
  );

  return (
    <>
      <PageHeader title={t.newGame.title}>
        <button className="primary" disabled={!deck} onClick={() => void save()}>
          {finished
            ? t.game.save
            : quick || prizes.length === PRIZE_COUNT
              ? t.newGame.start
              : t.newGame.startWith(prizes.length, PRIZE_COUNT)}
        </button>
      </PageHeader>
      {activeTournament && tournamentId === activeTournament.id && (
        <p className="tournament-banner">
          {t.newGame.tournamentBanner.before}
          <strong>{activeTournament.name}</strong>
          {t.newGame.tournamentBanner.round}
          {round ?? '—'}.
        </p>
      )}
      <section className="card form-grid">
        <label className="field">
          {t.newGame.deck}
          <select
            value={deckId}
            onChange={(e) => {
              setChosenDeckId(e.target.value);
              setPrizes([]);
            }}
          >
            {decks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
                {d.isCurrent ? t.newGame.current : ''}
              </option>
            ))}
          </select>
        </label>
        <TournamentFields
          tournamentId={tournamentId}
          round={round}
          onChange={(changes) => {
            setTournamentChoice(changes.tournamentId);
            setRoundChoice(changes.tournamentId === tournamentId ? changes.round : undefined);
          }}
        />
      </section>

      {quick ? (
        <>
          <section className="card">
            <h2>{t.newGame.game}</h2>
            <p className="muted">{t.newGame.quickHelp}</p>
            <ResultPicker
              value={entry.result}
              onChange={(result) => setEntry({ ...entry, result })}
            />
            <div className="form-grid">
              <label className="field">
                {t.common.opponentDeck}
                <select
                  value={entry.archetypeId ?? ''}
                  onChange={(e) => setEntry({ ...entry, archetypeId: e.target.value || null })}
                >
                  <option value="">{t.common.unknown}</option>
                  {archetypes?.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                {t.newGame.whoStartedOptional}
                <select
                  value={entry.wentFirst === null ? '' : entry.wentFirst ? 'me' : 'rival'}
                  onChange={(e) =>
                    setEntry({
                      ...entry,
                      wentFirst: e.target.value === '' ? null : e.target.value === 'me',
                    })
                  }
                >
                  <option value="">{t.newGame.notNoted}</option>
                  <option value="me">{t.common.me}</option>
                  <option value="rival">{t.common.opponent}</option>
                </select>
              </label>
              <label className="field">
                {t.newGame.opponentNameOptional}
                <input
                  value={entry.opponentName}
                  onChange={(e) => setEntry({ ...entry, opponentName: e.target.value })}
                />
              </label>
            </div>
            <label className="field">
              {t.newGame.notesOptional}
              <textarea
                rows={2}
                value={entry.notes}
                onChange={(e) => setEntry({ ...entry, notes: e.target.value })}
              />
            </label>
            <p className="muted">
              {t.newGame.missingArchetype.before}
              <Link to="/meta">{t.nav.meta}</Link>
              {t.newGame.missingArchetype.after}
            </p>
          </section>
          <details className="card collapsible">
            <summary>
              <h2>{t.newGame.prizesOptional}</h2>
            </summary>
            {prizePicker}
          </details>
        </>
      ) : (
        <section className="card">
          <h2>{t.newGame.prizesTitle}</h2>
          <p className="muted">{t.newGame.prizesHelp}</p>
          {prizePicker}
        </section>
      )}
    </>
  );
}
