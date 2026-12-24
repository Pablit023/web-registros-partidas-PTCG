import { type CatalogCard, cardmarketUrl } from '@pokehub/domain/catalog';
import type { SharedWant } from '@pokehub/domain/social';
import { type ReactNode, useState } from 'react';
import { Link } from 'react-router';
import { TcgdexFailed } from '../../components/CardBrowser';
import { CatalogTile } from '../../components/CatalogTile';
import { useCardValue, useCatalog } from '../../data/catalog';
import { useLanguage, useT } from '../../i18n';
import { cardPath } from './cardPath';
import { formatMoney } from './money';

const PAGE_SIZE = 24;

/** Una lista de wants, tuya o de otra persona, con el precio de cada carta y su enlace a Cardmarket. */
export function WantGrid<T extends SharedWant>({
  wants,
  children,
}: {
  wants: T[];
  /** Lo que va debajo de cada carta. Si no se dice, la cantidad y la nota. */
  children?: (want: T, name: string) => ReactNode;
}) {
  const t = useT();
  const catalog = useCatalog();
  const [limit, setLimit] = useState(PAGE_SIZE);
  if (catalog.failed) return <TcgdexFailed onRetry={catalog.retry} />;
  if (!catalog.data) {
    return (
      <p className="muted" role="status">
        {t.cards.loadingCatalog}
      </p>
    );
  }
  const { data } = catalog;
  return (
    <>
      <div className="card-grid catalog owned">
        {wants.slice(0, limit).map((want) => {
          const card = data.get(want.id);
          const name = card?.name ?? want.id;
          return (
            <div key={want.id} className="catalog-cell">
              {card ? (
                <Link to={cardPath(card.id)} className="catalog-tile">
                  <CatalogTile card={card} setName={data.setNameOf(card)} />
                </Link>
              ) : (
                <span className="card-name">{name}</span>
              )}
              {card && <Price card={card} />}
              {children ? (
                children(want, name)
              ) : (
                <span>
                  <strong>×{want.quantity}</strong> {want.notes}
                </span>
              )}
            </div>
          );
        })}
      </div>
      {wants.length > limit && (
        <p className="pages">
          <button onClick={() => setLimit(limit + PAGE_SIZE)}>
            {t.collection.more(wants.length - limit)}
          </button>
        </p>
      )}
    </>
  );
}

function Price({ card }: { card: CatalogCard }) {
  const language = useLanguage();
  const value = useCardValue(card.id).data;
  const price = value?.normal ?? value?.reverse;
  return (
    <a
      className="market-link"
      href={cardmarketUrl({ englishName: card.englishName, productId: value?.productId }, language)}
      target="_blank"
      rel="noopener noreferrer"
    >
      {price != null && <strong>{formatMoney(price)}</strong>} Cardmarket&nbsp;↗
    </a>
  );
}
