import {
  type CardSet,
  cardImageUrl,
  type Catalog,
  type CatalogCard,
  groupSets,
} from '@pokehub/domain/catalog';
import { useLayoutEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { loadSeries, useCatalog } from '../../data/catalog';
import { useAsync } from '../../data/useAsync';
import { useLanguage, useT } from '../../i18n';

/** Cuántas copias tienes de cada carta, por su id. */
type Owned = ReadonlyMap<string, number>;

function cardsBySet(catalog: Catalog): Map<string, CatalogCard[]> {
  const bySet = new Map<string, CatalogCard[]>();
  for (const card of catalog.cards) {
    const known = bySet.get(card.setId);
    if (known) known.push(card);
    else bySet.set(card.setId, [card]);
  }
  return bySet;
}

const countOwned = (cards: CatalogCard[], owned: Owned) =>
  cards.reduce((sum, card) => sum + (owned.has(card.id) ? 1 : 0), 0);

/** Por dónde iba la lista al entrar en una expansión, para seguir ahí al volver. */
let leftAt: number | null = null;

/** Todas las expansiones, por bloques y de la más nueva a la más antigua. */
export function SetList({
  catalog,
  owned,
  page = '/cartas',
}: {
  catalog: Catalog;
  owned: Owned;
  /** La página que abre cada expansión. */
  page?: string;
}) {
  const t = useT();
  const series = useAsync(loadSeries, useLanguage());
  const cards = useMemo(() => cardsBySet(catalog), [catalog]);
  const groups = useMemo(() => {
    // De alguna expansión TCGdex solo tiene el nombre.
    const sets = catalog.sets.filter((set) => cards.has(set.id));
    return groupSets(sets, series.data ?? []);
  }, [catalog, cards, series.data]);

  // Sin los bloques (sin conexión) salen todas seguidas.
  const ready = series.data !== undefined || series.failed;
  useLayoutEffect(() => {
    if (!ready || leftAt === null) return;
    window.scrollTo({ top: leftAt });
    leftAt = null;
  }, [ready]);

  if (!ready) {
    return (
      <p className="muted" role="status">
        {t.common.loading}
      </p>
    );
  }
  return groups.map((group) => (
    <section key={group.id} className="set-group">
      <h2>{group.name ?? (groups.length > 1 ? t.cards.otherSets : t.cards.allSets)}</h2>
      <ul className="set-grid">
        {group.sets.map((set) => (
          <li key={set.id}>
            <SetTile set={set} cards={cards.get(set.id) ?? []} owned={owned} page={page} />
          </li>
        ))}
      </ul>
    </section>
  ));
}

function SetTile({
  set,
  cards,
  owned,
  page,
}: {
  set: CardSet;
  cards: CatalogCard[];
  owned: Owned;
  page: string;
}) {
  const t = useT();
  const have = countOwned(cards, owned);
  return (
    <Link
      to={`${page}?expansion=${encodeURIComponent(set.id)}`}
      className="set-tile"
      onClick={() => {
        leftAt = window.scrollY;
        window.scrollTo({ top: 0 });
      }}
    >
      <SetArt set={set} cards={cards} />
      <span className="set-name">{set.name}</span>
      <span className="muted">
        {have > 0 ? t.cards.ownedInSet(have, cards.length) : t.cards.results(cards.length)}
      </span>
      {have > 0 && <progress max={cards.length} value={have} aria-hidden="true" />}
    </Link>
  );
}

/** El logotipo de la expansión o, si no tiene, sus tres últimas cartas con foto. */
function SetArt({ set, cards }: { set: CardSet; cards: CatalogCard[] }) {
  const [broken, setBroken] = useState<readonly string[]>([]);
  const drop = (image: string) => setBroken((before) => [...before, image]);
  const { logo } = set;
  if (logo && !broken.includes(logo)) {
    return (
      <span className="set-art">
        <img src={logo} alt="" loading="lazy" onError={() => drop(logo)} />
      </span>
    );
  }
  const photos = cards
    .flatMap((card) => (card.image ? [card.image] : []))
    .slice(-3)
    .filter((image) => !broken.includes(image));
  if (photos.length === 0) {
    return (
      <span className="set-art fan">
        <span className="blank" />
        <span className="blank" />
        <span className="blank" />
      </span>
    );
  }
  return (
    <span className="set-art fan">
      {photos.map((image) => (
        <img
          key={image}
          src={cardImageUrl(image, 'low.webp')}
          alt=""
          loading="lazy"
          onError={() => drop(image)}
        />
      ))}
    </span>
  );
}

/** En qué expansión estás, cuántas cartas llevas de ella y cómo volver a las demás. */
export function SetHeader({
  setId,
  owned,
  page = '/cartas',
}: {
  setId: string;
  owned: Owned;
  page?: string;
}) {
  const t = useT();
  const catalog = useCatalog().data;
  const set = catalog?.sets.find((one) => one.id === setId);
  const cards = useMemo(
    () => catalog?.cards.filter((card) => card.setId === setId) ?? [],
    [catalog, setId],
  );
  const have = countOwned(cards, owned);
  return (
    <div className="set-header">
      <Link className="button" to={page}>
        ‹ {t.cards.allSets}
      </Link>
      {set && (
        <>
          {set.logo && <img src={set.logo} alt="" />}
          <h2>{set.name}</h2>
          {have > 0 && <span className="muted">{t.cards.ownedInSet(have, cards.length)}</span>}
          {page === '/cartas' && (
            <Link
              className="button"
              to={`/coleccion/anadir?expansion=${encodeURIComponent(setId)}`}
            >
              {t.addMany.title}
            </Link>
          )}
        </>
      )}
    </div>
  );
}
