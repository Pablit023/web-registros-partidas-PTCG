import { useState } from 'react';
import { Link, useLocation, useNavigationType, useSearchParams } from 'react-router';
import { CardBrowser, type CardQuery } from '../../components/CardBrowser';
import { CatalogTile } from '../../components/CatalogTile';
import { PageHeader } from '../../components/ui';
import { useOwned } from '../../data/hooks';
import { useT } from '../../i18n';
import { cardPath } from './cardPath';
import { QuickAdd } from './QuickAdd';
import { SetHeader, SetList } from './SetList';

/**
 * Buscar cualquier carta. Se empieza por las expansiones, y al escribir o filtrar salen las cartas. La
 * búsqueda va en la dirección, para no perderla al volver de una ficha.
 */
export function SearchPage() {
  const t = useT();
  const owned = useOwned();
  const [params, setParams] = useSearchParams();
  // El texto vive en el estado para escribir sin saltos, y se copia en la dirección.
  const [text, setText] = useState(() => params.get('q') ?? '');
  // Con un enlace o con Atrás manda la dirección; los cambios de aquí la reemplazan.
  const { key } = useLocation();
  const navigation = useNavigationType();
  const [seen, setSeen] = useState(key);
  if (key !== seen) {
    setSeen(key);
    if (navigation !== 'REPLACE') setText(params.get('q') ?? '');
  }
  const query: CardQuery = {
    text,
    setId: params.get('expansion') ?? '',
    kind: params.get('tipo') ?? '',
    rarity: params.get('rareza') ?? '',
    page: Number(params.get('pagina')) || 1,
  };

  function onQuery(next: CardQuery) {
    setText(next.text);
    const values = {
      q: next.text,
      expansion: next.setId,
      tipo: next.kind,
      rareza: next.rarity,
      pagina: next.page > 1 ? String(next.page) : '',
    };
    const used = Object.entries(values).filter(([, value]) => value !== '');
    setParams(used, { replace: true });
    if (next.page !== query.page) window.scrollTo({ top: 0 });
  }

  return (
    <>
      <PageHeader title={t.nav.cards} />
      {query.setId && <SetHeader setId={query.setId} owned={owned} />}
      <CardBrowser
        query={query}
        onQuery={onQuery}
        renderStart={(catalog) => <SetList catalog={catalog} owned={owned} />}
        renderCard={(card, catalog) => (
          <div key={card.id} className="catalog-cell">
            <Link to={cardPath(card.id)} className="catalog-tile">
              <CatalogTile card={card} setName={catalog.setNameOf(card)} />
            </Link>
            <QuickAdd cardId={card.id} name={card.name} owned={owned.get(card.id) ?? 0} />
          </div>
        )}
      />
      <p className="muted credits">{t.cards.credits}</p>
    </>
  );
}
