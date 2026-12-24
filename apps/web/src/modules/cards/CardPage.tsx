import {
  cardImageUrl,
  cardmarketUrl,
  type CardPrice,
  type CatalogCard,
  type MarketData,
  readMarket,
  type TcgdexCard,
} from '@pokehub/domain/catalog';
import type { ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { TcgdexFailed } from '../../components/CardBrowser';
import { CardImage } from '../../components/CardImage';
import { Empty, formatDay } from '../../components/ui';
import { useCard, useCatalog } from '../../data/catalog';
import { TcgdexError } from '../../data/tcgdex';
import { useLanguage, useT } from '../../i18n';
import { formatMoney } from './money';
import { OwnedCard } from './OwnedCard';
import { WantedCard } from './WantedCard';

/** La ficha de una carta: foto grande, datos, precio y enlace a Cardmarket. */
export function CardPage() {
  const { id = '' } = useParams();
  const t = useT();
  const card = useCard(id);
  const catalog = useCatalog();
  const navigate = useNavigate();

  if (card.failed) {
    return card.error instanceof TcgdexError && card.error.status === 404 ? (
      <Empty>
        {t.cards.notFound} <Link to="/cartas">{t.nav.cards}</Link>
      </Empty>
    ) : (
      <TcgdexFailed onRetry={card.retry} />
    );
  }
  if (!card.data) {
    return (
      <p className="muted" role="status">
        {t.common.loading}
      </p>
    );
  }
  const known = catalog.data?.get(card.data.id);
  return (
    <>
      <p>
        <button className="link-button" onClick={() => navigate(-1)}>
          ← {t.cards.back}
        </button>
      </p>
      <Details card={card.data} known={known} />
    </>
  );
}

function Details({ card, known }: { card: TcgdexCard; known: CatalogCard | undefined }) {
  const t = useT();
  const image = card.image ?? known?.image;
  const englishName = known?.englishName ?? card.name;
  const total = card.set.cardCount?.official;
  const facts: [string, ReactNode][] = [
    [t.cards.set, <Link to={`/cartas?expansion=${card.set.id}`}>{card.set.name}</Link>],
    [t.cards.number, total ? `${card.localId}/${total}` : card.localId],
    [t.cards.rarity, card.rarity],
    [
      t.cards.kind,
      [card.stage, card.trainerType, card.types?.join(', ')].filter(Boolean).join(' · '),
    ],
    [t.cards.hp, card.hp],
    [t.cards.evolvesFrom, card.evolveFrom],
    [t.cards.standard, card.legal && (card.legal.standard ? t.cards.legal : t.cards.notLegal)],
    [t.cards.illustrator, card.illustrator],
  ];
  return (
    <article className="card-page">
      <CardImage src={image && cardImageUrl(image, 'high.webp')} className="card-image big" />
      <div>
        <h1>{card.name}</h1>
        {englishName !== card.name && <p className="muted">{englishName}</p>}
        <Market card={card} englishName={englishName} />
        <OwnedCard card={card} />
        <WantedCard cardId={card.id} name={card.name} />
        <section className="card">
          <dl className="facts">
            {facts.map(
              ([label, value]) =>
                Boolean(value) && (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ),
            )}
          </dl>
          {card.effect && <p>{card.effect}</p>}
          {card.abilities?.map((ability, index) => (
            <Text key={index} title={ability.name} note={ability.type} text={ability.effect} />
          ))}
          {card.attacks?.map((attack, index) => (
            <Text
              key={index}
              title={attack.name}
              note={[attack.cost?.join(' · '), attack.damage].filter(Boolean).join(' — ')}
              text={attack.effect}
            />
          ))}
        </section>
      </div>
    </article>
  );
}

function Text({ title, note, text }: { title?: string; note?: string; text?: string }) {
  return (
    <div className="card-text">
      <h3>{title}</h3>
      {note && <p className="muted">{note}</p>}
      {text && <p>{text}</p>}
    </div>
  );
}

function Market({ card, englishName }: { card: TcgdexCard; englishName: string }) {
  const t = useT();
  const language = useLanguage();
  const market = readMarket(card);
  return (
    <section className="card market">
      <h2>{t.cards.price}</h2>
      {market ? <Prices market={market} /> : <p>{t.cards.noPrice}</p>}
      <p>
        <a
          className="button primary"
          href={cardmarketUrl({ englishName, productId: market?.productId }, language)}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t.cards.openMarket}
        </a>
      </p>
      {market?.updated && <p className="muted">{t.cards.priceDate(formatDay(market.updated))}</p>}
    </section>
  );
}

function Prices({ market }: { market: MarketData }) {
  const t = useT();
  const rows: [string, CardPrice][] = [[t.cards.normalPrice, market.normal]];
  if (market.reverse) rows.push([t.cards.reversePrice, market.reverse]);
  const money = (value: number | null) => (value === null ? '—' : formatMoney(value));
  return (
    <div className="table-scroll">
      <table className="table static">
        <thead>
          <tr>
            <th />
            <th className="num">{t.cards.low}</th>
            <th className="num">{t.cards.trend}</th>
            <th className="num">{t.cards.average}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, price]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td className="num">{money(price.low)}</td>
              <td className="num">{money(price.trend)}</td>
              <td className="num">{money(price.average)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
