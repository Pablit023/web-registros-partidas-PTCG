import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { DeckIcons } from '../../components/DeckIcons';
import { ScopeSelect } from '../../components/ScopeSelect';
import { WinRateChart } from '../../components/WinRateChart';
import { Empty, PageHeader } from '../../components/ui';
import { cardImageKeys, saveCardImages } from '../../data/cardImages';
import { translateDeckCards, type TranslationResult } from '../../data/cardTranslation';
import { db } from '../../data/db';
import { addDeck, deleteDeck, setCurrentDeck, updateDeck } from '../../data/store';
import { useArchetypes, useDecks, useGames } from '../../data/hooks';
import { cardKey, logNameOf } from '@pokehub/domain/cardNames';
import { parseDeckList } from '@pokehub/domain/deckParser';
import { WIN_RATE_WINDOW } from '@pokehub/domain/stats';
import { type GameScope, gamesInScope } from '@pokehub/domain/tournaments';
import { guessDeckIcons, parseIcons } from '@pokehub/domain/pokemonIcons';
import type { Deck, DeckCard } from '@pokehub/domain/types';
import { getMessages, useT } from '../../i18n';
import { DeckNeeds } from './DeckNeeds';

const CATEGORIES = ['pokemon', 'trainer', 'energy'] as const;

export function DecksPage() {
  const t = useT();
  const decks = useDecks();
  const archetypes = useArchetypes();
  const [openId, setOpenId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <>
      <PageHeader title={t.decks.title} />
      <div className="split">
        <section className="card">
          <h2>{t.decks.saved}</h2>
          {decks?.length === 0 && <Empty>{t.decks.empty}</Empty>}
          {decks && decks.length > 0 && <CardImagesStatus decks={decks} />}
          <ul className="deck-list">
            {decks?.map((deck) => (
              <li key={deck.id} className={deck.isCurrent ? 'deck-row current' : 'deck-row'}>
                <div className="deck-row-main">
                  <DeckIcons
                    icons={
                      deck.icons?.length ? deck.icons : guessDeckIcons(deck.cards, archetypes ?? [])
                    }
                    label=""
                  />
                  <button
                    className="link"
                    onClick={() => {
                      setOpenId(openId === deck.id ? null : deck.id);
                      setEditingId(null);
                    }}
                  >
                    {deck.name}
                  </button>
                  {deck.isCurrent && <span className="badge badge-current">{t.decks.current}</span>}
                  <span className="muted">
                    {t.decks.cardCount(deck.cards.reduce((sum, card) => sum + card.count, 0))}
                  </span>
                </div>
                <div className="row-actions">
                  {!deck.isCurrent && (
                    <button onClick={() => void setCurrentDeck(deck.id)}>
                      {t.decks.makeCurrent}
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setEditingId(editingId === deck.id ? null : deck.id);
                      setOpenId(null);
                    }}
                  >
                    {t.common.edit}
                  </button>
                  <button className="danger" onClick={() => void confirmDelete(deck)}>
                    {t.common.delete}
                  </button>
                </div>
                {openId === deck.id && (
                  <>
                    <DeckWinRate deck={deck} />
                    <DeckCards deck={deck} />
                    <DeckNeeds deck={deck} />
                    <p className="row-actions">
                      <Link className="button" to={`/manos?mazo=${deck.id}`}>
                        {t.nav.hands}
                      </Link>
                      <Link className="button" to={`/imagenes?mazo=${deck.id}`}>
                        {t.create.image}
                      </Link>
                      <Link className="button" to={`/proxies?mazo=${deck.id}`}>
                        {t.nav.proxies}
                      </Link>
                    </p>
                  </>
                )}
                {editingId === deck.id && (
                  <DeckEditor deck={deck} onClose={() => setEditingId(null)} />
                )}
              </li>
            ))}
          </ul>
        </section>
        <div className="split-end">
          <ImportDeck isFirst={decks?.length === 0} />
        </div>
      </div>
    </>
  );
}

function ImportDeck({ isFirst }: { isFirst: boolean }) {
  const t = useT();
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [makeCurrent, setMakeCurrent] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lastImport, setLastImport] = useState<TranslationResult | null>(null);
  const parsed = useMemo(() => parseDeckList(text), [text]);

  async function save() {
    setSaving(true);
    try {
      const translation = await translateDeckCards(parsed.cards);
      await addDeck({
        name: name.trim() || guessDeckName(parsed.cards.map((c) => c.name)),
        cards: translation.cards,
        isCurrent: makeCurrent || isFirst,
        createdAt: new Date().toISOString(),
        rawText: text,
      });
      // Las fotos de las cartas se bajan en segundo plano, para tenerlas sin conexión.
      void saveCardImages(translation.cards);
      setName('');
      setText('');
      setLastImport(translation);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card">
      <h2>{t.decks.importTitle}</h2>
      <p className="muted">
        {t.decks.importHelp.before}
        <strong>{t.decks.importHelp.button}</strong>
        {t.decks.importHelp.after}
      </p>
      <label className="field">
        {t.decks.deckName}
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Dragapult ex" />
      </label>
      <label className="field">
        {t.decks.list}
        <textarea
          rows={8}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={'Pokémon: 13\n4 Dreepy TWM 128\n...'}
        />
      </label>
      {text.trim() !== '' && (
        <p className={parsed.warnings.length > 0 ? 'warning' : 'ok'}>
          {t.common.cardsSummary(parsed.cards.length, parsed.total)}
          {parsed.warnings.slice(0, 3).map((w) => (
            <span key={t.deckWarning(w)} className="block">
              {t.deckWarning(w)}
            </span>
          ))}
        </p>
      )}
      <div className="form-actions">
        <label className="check">
          <input
            type="checkbox"
            checked={makeCurrent}
            onChange={(e) => setMakeCurrent(e.target.checked)}
          />
          {t.decks.makeCurrentCheck}
        </label>
        <button
          className="primary"
          disabled={parsed.cards.length === 0 || saving}
          onClick={() => void save()}
        >
          {saving ? t.common.translating : t.decks.saveDeck}
        </button>
      </div>
      {lastImport && <TranslationSummary result={lastImport} />}
    </section>
  );
}

/** La gráfica del % de victorias de un mazo, con su propio selector de partidas. */
function DeckWinRate({ deck }: { deck: Deck }) {
  const t = useT();
  const games = useGames();
  const [scope, setScope] = useState<GameScope>('all');
  if (games === undefined) return null;
  return (
    <div className="deck-win-rate">
      <div className="card-title-row">
        <h3>{t.winRateChart.title}</h3>
        <ScopeSelect value={scope} onChange={setScope} />
      </div>
      <p className="muted">{t.winRateChart.hint(WIN_RATE_WINDOW)}</p>
      <WinRateChart games={gamesInScope(games, scope)} deckKey={deck.id} />
    </div>
  );
}

function DeckCards({ deck }: { deck: Deck }) {
  const t = useT();
  return (
    <div className="deck-cards">
      {CATEGORIES.map((category) => {
        const cards = deck.cards.filter((card) => card.category === category);
        if (cards.length === 0) return null;
        return (
          <div key={category}>
            <h3>
              {t.categories[category]} ({cards.reduce((sum, card) => sum + card.count, 0)})
            </h3>
            <ul>
              {cards.map((card) => (
                <li key={cardKey(card)}>
                  {card.count} {logNameOf(card)}{' '}
                  <span className="muted">
                    {card.logName && card.logName !== card.name ? `${card.name} · ` : ''}
                    {card.set} {card.number}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

/** Sin nombre, el mazo se llama como su primer Pokémon ex o, si no tiene, su primer Pokémon. */
function guessDeckName(names: string[]): string {
  return names.find((name) => / ex$/i.test(name)) ?? names[0] ?? getMessages().decks.unnamed;
}

function TranslationSummary({ result }: { result: TranslationResult }) {
  const t = useT();
  if (result.error) {
    return (
      <p className="warning">
        {t.decks.tcgdexUnreachable}
        {t.decks.translationError.before}
        <strong>{t.common.edit}</strong>
        {t.decks.translationError.after}
      </p>
    );
  }
  if (result.missing.length === 0) {
    return <p className="ok">{t.decks.allTranslated}</p>;
  }
  return (
    <p className="warning">
      {t.decks.missing.before(result.missing.join(', '))}
      <strong>{t.common.edit}</strong>
      {t.decks.missing.after}
    </p>
  );
}

/** Cambia el nombre, la lista y el nombre en español de cada carta de un mazo ya guardado. */
function DeckEditor({ deck, onClose }: { deck: Deck; onClose: () => void }) {
  const t = useT();
  const [name, setName] = useState(deck.name);
  const [iconsText, setIconsText] = useState((deck.icons ?? []).join(', '));
  const [text, setText] = useState(deck.rawText || formatDeckList(deck.cards));
  const [translations, setTranslations] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      deck.cards.filter((c) => c.logName).map((c) => [cardKey(c), c.logName ?? '']),
    ),
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<TranslationResult | null>(null);
  const parsed = useMemo(() => parseDeckList(text), [text]);

  const withTranslations = (cards: DeckCard[]): DeckCard[] =>
    cards.map((card) => {
      const logName = translations[cardKey(card)]?.trim();
      const { logName: _old, ...rest } = card;
      void _old;
      return logName ? { ...rest, logName } : rest;
    });

  async function translate() {
    setBusy(true);
    const result = await translateDeckCards(withTranslations(parsed.cards));
    setTranslations((current) => {
      const next = { ...current };
      for (const card of result.cards) {
        if (card.logName && !next[cardKey(card)]?.trim()) next[cardKey(card)] = card.logName;
      }
      return next;
    });
    setMessage(result);
    setBusy(false);
  }

  async function save() {
    await updateDeck(deck.id, {
      name: name.trim() || deck.name,
      icons: parseIcons(iconsText),
      cards: withTranslations(parsed.cards),
      rawText: text,
    });
    void saveCardImages(parsed.cards);
    onClose();
  }

  return (
    <div className="deck-editor">
      <label className="field">
        {t.decks.deckName}
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="field">
        {t.decks.icons}
        <input
          value={iconsText}
          onChange={(e) => setIconsText(e.target.value)}
          placeholder="dragapult, dusknoir"
        />
      </label>
      <label className="field">
        {t.decks.listEdit}
        <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <p className={parsed.warnings.length > 0 ? 'warning' : 'muted'}>
        {t.common.cardsSummary(parsed.cards.length, parsed.total)}
        {parsed.warnings.slice(0, 3).map((w) => (
          <span key={t.deckWarning(w)} className="block">
            {t.deckWarning(w)}
          </span>
        ))}
      </p>

      <h3>{t.decks.logNames}</h3>
      <table className="table translations">
        <thead>
          <tr>
            <th>{t.decks.deckCard}</th>
            <th>{t.decks.logName}</th>
          </tr>
        </thead>
        <tbody>
          {parsed.cards.map((card) => (
            <tr key={cardKey(card)}>
              <td>
                {card.count} {card.name}{' '}
                <span className="muted">
                  {card.set} {card.number}
                </span>
              </td>
              <td>
                <input
                  value={translations[cardKey(card)] ?? ''}
                  placeholder={card.name}
                  aria-label={t.decks.logNameOf(card.name)}
                  onChange={(e) =>
                    setTranslations((current) => ({ ...current, [cardKey(card)]: e.target.value }))
                  }
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {message && <TranslationSummary result={message} />}

      <div className="form-actions">
        <button disabled={busy || parsed.cards.length === 0} onClick={() => void translate()}>
          {busy ? t.common.translating : t.decks.translateMissing}
        </button>
        <div className="row-actions">
          <button onClick={onClose}>{t.common.cancel}</button>
          <button
            className="primary"
            disabled={parsed.cards.length === 0}
            onClick={() => void save()}
          >
            {t.decks.saveChanges}
          </button>
        </div>
      </div>
    </div>
  );
}

/** La lista en el formato de TCG Live, para los mazos guardados sin el texto original. */
function formatDeckList(cards: DeckCard[]): string {
  const titles = { pokemon: 'Pokémon', trainer: 'Trainer', energy: 'Energy' };
  return CATEGORIES.map((category) => {
    const group = cards.filter((c) => c.category === category);
    if (group.length === 0) return '';
    const total = group.reduce((sum, c) => sum + c.count, 0);
    const lines = group.map((c) => `${c.count} ${c.name} ${c.set} ${c.number}`.trim());
    return [`${titles[category]}: ${total}`, ...lines].join('\n');
  })
    .filter(Boolean)
    .join('\n\n');
}

async function confirmDelete(deck: Deck) {
  if (window.confirm(getMessages().decks.confirmDelete(deck.name))) await deleteDeck(deck);
}

/** Cuántas fotos de las cartas de los mazos hay guardadas, y un botón para bajar las que falten. */
function CardImagesStatus({ decks }: { decks: Deck[] }) {
  const t = useT();
  const cards = useMemo(() => decks.flatMap((deck) => deck.cards), [decks]);
  const keys = useMemo(() => cardImageKeys(cards), [cards]);
  const stored = useLiveQuery(
    async () => (await db.cardImages.bulkGet(keys)).filter(Boolean).length,
    [keys],
  );
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (stored === undefined) return null;
  const missing = keys.length - stored;

  async function download() {
    setBusy(true);
    const saved = await saveCardImages(cards);
    setFailed(saved < missing);
    setBusy(false);
  }

  return (
    <div className="card-images-status">
      <span className="muted">
        {t.decks.images(stored, keys.length)}
        {missing === 0 && t.decks.imagesComplete}
      </span>
      {missing > 0 && (
        <button disabled={busy} onClick={() => void download()}>
          {busy ? t.decks.downloading : t.decks.downloadMissing(missing)}
        </button>
      )}
      {failed && !busy && missing > 0 && <span className="warning">{t.decks.imagesFailed}</span>}
    </div>
  );
}
