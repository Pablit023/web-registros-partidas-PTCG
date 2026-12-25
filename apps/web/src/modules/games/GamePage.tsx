import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import {
  Empty,
  formatDate,
  FriendStar,
  fromLocalInput,
  PageHeader,
  profilePath,
  ResultPicker,
  ResultBadge,
  toLocalInput,
} from '../../components/ui';
import { TournamentFields } from './TournamentFields';
import { deleteGame, saveGame } from '../../data/store';
import { CardImage } from '../../components/CardImage';
import { PrizePicker } from './PrizePicker';
import { imageOf, useCardImages } from '../../data/cardImages';
import { useArchetypes, useDecks, useFriendIds, useGame, usePlayerName } from '../../data/hooks';
import { profileId } from '@pokehub/domain/profiles';
import { logNameOf } from '@pokehub/domain/cardNames';
import { detectArchetype, scoreArchetypes } from '@pokehub/domain/detection';
import { parseGameLog, type ParsedLog } from '@pokehub/domain/logParser';
import { markTakenPrizes, PRIZE_COUNT } from '@pokehub/domain/prizes';
import { formatPercent } from '@pokehub/domain/stats';
import type { Archetype, Game } from '@pokehub/domain/types';
import { playSound, soundForSavedGame } from '../../sound';
import { getMessages, useT } from '../../i18n';
import { hasReplay } from '@pokehub/domain/replay';

export function GamePage() {
  const t = useT();
  const { id } = useParams();
  const game = useGame(id);
  const archetypes = useArchetypes();

  if (game === undefined || archetypes === undefined) return null;
  if (game === null) {
    return (
      <>
        <PageHeader title={t.game.title} />
        <Empty>
          {t.game.notFound} <Link to="/partidas">{t.game.backToHistory}</Link>
        </Empty>
      </>
    );
  }
  return <GameEditor key={game.id} game={game} archetypes={archetypes} />;
}

function GameEditor({ game, archetypes }: { game: Game; archetypes: Archetype[] }) {
  const friendIds = useFriendIds();
  const t = useT();
  const navigate = useNavigate();
  const playerName = usePlayerName();
  const decks = useDecks();
  const deck = decks?.find((d) => d.id === game.deckId);
  const [draft, setDraft] = useState<Game>(game);
  const [parsed, setParsed] = useState<ParsedLog | null>(null);
  const [unmatchedPrizes, setUnmatchedPrizes] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const prizeImages = useCardImages(draft.prizes);

  const update = (changes: Partial<Game>) => {
    setDraft((current) => ({ ...current, ...changes }));
    setSaved(false);
  };

  const candidates = useMemo(
    () => scoreArchetypes(draft.opponentCards, archetypes).slice(0, 4),
    [draft.opponentCards, archetypes],
  );

  function readLog(log: string) {
    const result = parseGameLog(log, playerName);
    const detected = detectArchetype(result.opponentCards, archetypes);
    const marked = markTakenPrizes(draft.prizes, result.myPrizeCards);
    setParsed(result);
    setUnmatchedPrizes(marked.unmatched);
    if (marked.unmatched.length > 0) playSound('error');
    update({
      log,
      opponentName: result.opponent ?? draft.opponentName,
      result: result.result ?? draft.result,
      wentFirst: result.wentFirst ?? draft.wentFirst,
      turns: result.turns > 0 ? result.turns : draft.turns,
      winReason: result.winReason || draft.winReason,
      opponentCards: result.opponentCards,
      detectedArchetypeId: detected?.archetype.id ?? null,
      archetypeId: detected?.archetype.id ?? draft.archetypeId,
      prizes: marked.prizes,
    });
  }

  async function save() {
    const finished: Game = { ...draft, status: draft.result ? 'finished' : 'in_progress' };
    await saveGame(finished);
    setDraft(finished);
    setSaved(true);
    playSound(soundForSavedGame(finished.status === 'finished' ? finished.result : null));
  }

  async function remove() {
    if (!window.confirm(getMessages().game.confirmDelete)) return;
    await deleteGame(game.id);
    navigate('/partidas');
  }

  const takenCount = draft.prizes.filter((p) => p.taken).length;

  return (
    <>
      <PageHeader title={`${draft.deckName || t.game.title} · ${formatDate(draft.playedAt)}`}>
        <ResultBadge result={draft.status === 'finished' ? draft.result : null} />
        {hasReplay(game.log, playerName) && (
          <Link className="button" to={`/repeticiones/${game.id}`}>
            ▶︎ {t.replay.watch}
          </Link>
        )}
        <button className="danger" onClick={() => void remove()}>
          {t.common.delete}
        </button>
        <button className="primary" onClick={() => void save()}>
          {draft.result ? t.game.save : t.game.saveInProgress}
        </button>
      </PageHeader>
      {saved && <p className="ok">{t.game.saved}</p>}

      <div className="split wide-end">
        <div>
          {(draft.prizes.length > 0 || deck) && (
            <section className="card">
              <h2>
                {t.game.prizes}{' '}
                <span className="muted">{t.game.taken(takenCount, PRIZE_COUNT)}</span>
              </h2>
              <p className="muted">
                {t.game.prizesHelp}
                {draft.prizes.length < PRIZE_COUNT && t.game.prizesMissingHelp}
              </p>
              <div className="prize-slots">
                {draft.prizes.map((prize, i) => (
                  <button
                    key={i}
                    className={prize.taken ? 'prize-slot filled taken' : 'prize-slot filled'}
                    aria-pressed={prize.taken}
                    onClick={() => {
                      playSound(prize.taken ? 'unprize' : 'prize');
                      update({
                        prizes: draft.prizes.map((p, j) =>
                          j === i ? { ...p, taken: !p.taken } : p,
                        ),
                      });
                    }}
                  >
                    <CardImage src={imageOf(prizeImages, prize)} className="card-thumb" />
                    <span className="prize-name">{logNameOf(prize)}</span>
                    <span className="remove">{prize.taken ? '✓' : ''}</span>
                  </button>
                ))}
                {Array.from({ length: Math.max(0, PRIZE_COUNT - draft.prizes.length) }, (_, i) => (
                  <div key={`hueco-${i}`} className="prize-slot">
                    {t.common.prize(draft.prizes.length + i + 1)}
                  </div>
                ))}
              </div>
              {deck && draft.prizes.length < PRIZE_COUNT && (
                <details className="collapsible add-prizes">
                  <summary>
                    <h3>{t.game.addMissingPrizes}</h3>
                  </summary>
                  <PrizePicker
                    cards={deck.cards}
                    prizes={draft.prizes}
                    onChange={(prizes) => update({ prizes })}
                    hideSlots
                  />
                </details>
              )}
              {unmatchedPrizes.length > 0 && (
                <p className="warning">{t.game.unmatchedPrizes(unmatchedPrizes.join(', '))}</p>
              )}
            </section>
          )}

          {/* En un torneo en físico no hay log: se queda plegado y es opcional. */}
          <details className="card collapsible" open={!draft.tournamentId || draft.log !== ''}>
            <summary>
              <h2>
                {t.game.log}
                {draft.tournamentId ? t.game.optional : ''}
              </h2>
            </summary>
            <p className="muted">{t.game.logHelp}</p>
            <textarea
              rows={draft.log ? 8 : 5}
              value={draft.log}
              placeholder={t.game.logPlaceholder}
              onChange={(e) => update({ log: e.target.value })}
              onPaste={(e) => {
                const text = e.clipboardData.getData('text');
                if (draft.log.trim() === '' && text.trim() !== '') {
                  e.preventDefault();
                  readLog(text);
                }
              }}
            />
            <div className="form-actions">
              <span className="muted">
                {parsed && t.game.logSummary(parsed.turns, parsed.opponentCards.length)}
              </span>
              <button disabled={draft.log.trim() === ''} onClick={() => readLog(draft.log)}>
                {t.game.readLog}
              </button>
            </div>
            {parsed?.warnings.map((w) => (
              <p key={w.type} className="warning">
                {t.logWarning(w)}
              </p>
            ))}
          </details>

          {draft.opponentCards.length > 0 && (
            <section className="card">
              <h2>{t.game.opponentCards}</h2>
              <div className="chips">
                {draft.opponentCards.map((card) => (
                  <span key={card} className="chip static">
                    {card}
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>
        <div className="split-end">
          <section className="card">
            <h2>{t.resultLabel}</h2>
            <ResultPicker value={draft.result} onChange={(result) => update({ result })} />

            <div className="form-grid">
              <label className="field">
                {t.common.opponentDeck}
                <select
                  value={draft.archetypeId ?? ''}
                  onChange={(e) => update({ archetypeId: e.target.value || null })}
                >
                  <option value="">{t.common.unknown}</option>
                  {archetypes.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                {t.common.opponentName}
                <input
                  value={draft.opponentName}
                  onChange={(e) => update({ opponentName: e.target.value })}
                />
                {game.opponentName.trim() && (
                  <span className="field-link">
                    <Link to={profilePath(game.opponentName)}>
                      {t.profiles.viewProfileOf(game.opponentName.trim())}
                    </Link>
                    {friendIds.has(profileId(game.opponentName)) && <FriendStar />}
                  </span>
                )}
              </label>
              <label className="field">
                {t.common.whoStarted}
                <select
                  value={draft.wentFirst === null ? '' : draft.wentFirst ? 'me' : 'rival'}
                  onChange={(e) =>
                    update({ wentFirst: e.target.value === '' ? null : e.target.value === 'me' })
                  }
                >
                  <option value="">{t.game.unknownOrder}</option>
                  <option value="me">{t.common.me}</option>
                  <option value="rival">{t.common.opponent}</option>
                </select>
              </label>
              <label className="field">
                {t.common.turns}
                <input
                  type="number"
                  min={0}
                  value={draft.turns ?? ''}
                  onChange={(e) =>
                    update({ turns: e.target.value === '' ? null : Number(e.target.value) })
                  }
                />
              </label>
              <label className="field">
                {t.game.howItEnded}
                <input
                  list="win-reasons"
                  value={draft.winReason}
                  onChange={(e) => update({ winReason: e.target.value })}
                />
                <datalist id="win-reasons">
                  {t.game.winReasons.map((r) => (
                    <option key={r} value={r} />
                  ))}
                </datalist>
              </label>
              <label className="field">
                {t.common.date}
                <input
                  type="datetime-local"
                  value={toLocalInput(draft.playedAt)}
                  onChange={(e) =>
                    e.target.value && update({ playedAt: fromLocalInput(e.target.value) })
                  }
                />
              </label>
              <TournamentFields
                tournamentId={draft.tournamentId ?? null}
                round={draft.round ?? null}
                onChange={update}
              />
            </div>

            {candidates.length > 0 && (
              <div className="candidates">
                <span className="muted">{t.game.candidates}</span>
                {candidates.map((c) => (
                  <button
                    key={c.archetype.id}
                    className={draft.archetypeId === c.archetype.id ? 'chip selected' : 'chip'}
                    onClick={() => update({ archetypeId: c.archetype.id })}
                    title={t.game.keyCardsSeen(c.matched.join(', '))}
                  >
                    {c.archetype.name} · {formatPercent(c.score)}
                  </button>
                ))}
              </div>
            )}
            {draft.log && candidates.length === 0 && (
              <p className="muted">
                {t.game.noCandidates.before}
                <Link to="/meta">{t.game.noCandidates.link}</Link>
                {t.game.noCandidates.after}
              </p>
            )}

            <label className="field">
              {t.common.notes}
              <textarea
                rows={3}
                value={draft.notes}
                onChange={(e) => update({ notes: e.target.value })}
                placeholder={t.game.notesPlaceholder}
              />
            </label>
          </section>
        </div>
      </div>
    </>
  );
}
