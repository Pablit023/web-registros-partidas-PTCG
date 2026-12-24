import { useState } from 'react';
import { Empty, PageHeader } from '../../components/ui';
import { db, newId } from '../../data/db';
import { useArchetypes } from '../../data/hooks';
import { DeckIcons } from '../../components/DeckIcons';
import { formatKeyCards, parseKeyCards } from '@pokehub/domain/keyCards';
import { parseIcons } from '@pokehub/domain/pokemonIcons';
import { META_SEED } from '@pokehub/domain/metaSeed';
import type { Archetype } from '@pokehub/domain/types';
import { getMessages, useT } from '../../i18n';

export function MetaPage() {
  const t = useT();
  const archetypes = useArchetypes();
  const [filter, setFilter] = useState('');
  if (archetypes === undefined) return null;

  const missingSeed = META_SEED.filter(
    (seed) => !archetypes.some((a) => a.name.toLowerCase() === seed.name.toLowerCase()),
  );
  const shown = archetypes.filter((a) =>
    a.name.toLowerCase().includes(filter.trim().toLowerCase()),
  );

  async function add() {
    await db.archetypes.add({ id: newId(), name: t.meta.newDeck, keyCards: [] });
    setFilter(t.meta.newDeck);
  }

  async function restoreSeed() {
    await db.archetypes.bulkAdd(missingSeed.map((seed) => ({ ...seed, id: newId() })));
  }

  return (
    <>
      <PageHeader title={t.meta.title}>
        {missingSeed.length > 0 && (
          <button onClick={() => void restoreSeed()}>{t.meta.restore(missingSeed.length)}</button>
        )}
        <button className="primary" onClick={() => void add()}>
          {t.meta.add}
        </button>
      </PageHeader>
      <p className="muted">
        {t.meta.help.before}
        <strong>{t.meta.help.keyCards}</strong>
        {t.meta.help.middle}
        <strong>{t.meta.help.icons}</strong>
        {t.meta.help.after}
      </p>
      <input
        className="search"
        type="search"
        placeholder={t.meta.search}
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      />
      {shown.length === 0 && <Empty>{t.meta.noMatches}</Empty>}
      <div className="meta-grid">
        {shown.map((archetype) => (
          <ArchetypeCard key={archetype.id} archetype={archetype} />
        ))}
      </div>
    </>
  );
}

function ArchetypeCard({ archetype }: { archetype: Archetype }) {
  const t = useT();
  const [name, setName] = useState(archetype.name);
  const [cardsText, setCardsText] = useState(formatKeyCards(archetype.keyCards));
  const savedIcons = (archetype.icons ?? []).join(', ');
  const [iconsText, setIconsText] = useState(savedIcons);
  const dirty =
    name !== archetype.name ||
    cardsText !== formatKeyCards(archetype.keyCards) ||
    iconsText !== savedIcons;

  async function save() {
    const keyCards = parseKeyCards(cardsText);
    const icons = parseIcons(iconsText);
    await db.archetypes.update(archetype.id, {
      name: name.trim() || archetype.name,
      keyCards,
      icons,
    });
    setCardsText(formatKeyCards(keyCards));
    setIconsText(icons.join(', '));
  }

  async function remove() {
    const games = await db.games.where('archetypeId').equals(archetype.id).count();
    if (!window.confirm(getMessages().meta.confirmDelete(archetype.name, games))) return;
    await db.transaction('rw', db.archetypes, db.games, async () => {
      await db.games.where('archetypeId').equals(archetype.id).modify({ archetypeId: null });
      await db.archetypes.delete(archetype.id);
    });
  }

  return (
    <section className="card archetype">
      <div className="archetype-head">
        <DeckIcons icons={parseIcons(iconsText)} label="" />
        <input
          className="archetype-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-label={t.meta.deckName}
        />
      </div>
      <input
        value={iconsText}
        onChange={(e) => setIconsText(e.target.value)}
        aria-label={t.meta.icons}
        placeholder={t.meta.iconsPlaceholder}
        title={t.meta.iconsHelp}
      />
      <textarea
        rows={Math.max(3, cardsText.split('\n').length)}
        value={cardsText}
        onChange={(e) => setCardsText(e.target.value)}
        aria-label={t.meta.keyCards}
        placeholder={'3 Dragapult ex\n2 Drakloak'}
      />
      <div className="form-actions">
        <button className="danger" onClick={() => void remove()}>
          {t.common.delete}
        </button>
        <button className="primary" disabled={!dirty} onClick={() => void save()}>
          {t.common.save}
        </button>
      </div>
    </section>
  );
}
