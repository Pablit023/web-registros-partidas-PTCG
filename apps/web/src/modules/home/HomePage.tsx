import { Link } from 'react-router';
import { formatPercent, overall } from '@pokehub/domain/stats';
import { GamesTable } from '../../components/GamesTable';
import { SectionIcon } from '../../components/SectionIcon';
import { Empty } from '../../components/ui';
import { useCollection, useCurrentDeck, useGames, usePlayerName, useWants } from '../../data/hooks';
import { useT } from '../../i18n';
import { LegacyImport } from '../account/LegacyImport';
import { type Section, SECTIONS } from '../../sections';

const RECENT_GAMES = 5;

/** El menú de inicio: un acceso a cada sección de la app y las últimas partidas. */
export function HomePage() {
  const t = useT();
  const playerName = usePlayerName();
  const isEmpty = useGames()?.length === 0;
  return (
    <>
      <header className="home-header">
        <h1>{t.home.greeting(playerName)}</h1>
        <p className="muted">{t.home.intro}</p>
      </header>
      <section aria-label={t.home.sections} className="hub">
        {SECTIONS.map((section) => (
          <SectionCard key={section.id} section={section} />
        ))}
      </section>
      {isEmpty && <LegacyImport />}
      <div className="split">
        <RecentGames />
        <aside className="split-end home-side">
          <CurrentDeck />
          <Papers />
        </aside>
      </div>
    </>
  );
}

function SectionCard({ section }: { section: Section }) {
  const t = useT();
  const [main] = section.links;
  const name = t.nav.groups[section.id];
  return (
    <article className={`hub-card section-${section.id}`}>
      <span className="hub-icon">
        <SectionIcon id={section.id} />
      </span>
      <h2>
        <Link to={main.to} className="hub-main">
          {name}
        </Link>
      </h2>
      <p className="muted">{t.home.about[section.id]}</p>
      {section.links.length > 1 && (
        <ul className="hub-links">
          {section.links.map((link) => (
            <li key={link.to}>
              <Link to={link.to}>{t.nav[link.label]}</Link>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

/** El mazo con el que juegas ahora, cómo le va y la entrada rápida a otra partida. */
function CurrentDeck() {
  const t = useT();
  const deck = useCurrentDeck();
  const games = useGames();
  if (deck === undefined || games === undefined) return null;
  const record = overall(games.filter((game) => game.deckId === deck?.id));
  return (
    <section className="card section-decks">
      <h2>{t.profile.parts.deck}</h2>
      {deck ? (
        <>
          <p className="home-deck">{deck.name}</p>
          {record.games > 0 && (
            <p className="muted">
              {t.common.games(record.games)}
              {t.history.winsSuffix(formatPercent(record.winRate))}
            </p>
          )}
          <Link to="/partidas/nueva" className="button primary">
            {t.nav.newGame}
          </Link>
        </>
      ) : (
        <Empty>
          {t.profile.noDeck} <Link to="/mazos">{t.nav.decks}</Link>
        </Empty>
      )}
    </section>
  );
}

/** Cuántas cartas tienes en papel y cuántas buscas. */
function Papers() {
  const t = useT();
  const items = useCollection();
  const wants = useWants();
  if (items === undefined || wants === undefined) return null;
  const copies = items.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <div className="home-counts">
      <Link to="/coleccion" className="tile section-cards">
        <span className="tile-label">{t.nav.collection}</span>
        <span className="tile-value">{copies}</span>
      </Link>
      <Link to="/wants" className="tile section-cards">
        <span className="tile-label">{t.nav.wants}</span>
        <span className="tile-value">{wants.length}</span>
      </Link>
    </div>
  );
}

function RecentGames() {
  const t = useT();
  const games = useGames();
  if (games === undefined) return null;
  const record = overall(games);
  return (
    <section className="card">
      <div className="card-title-row">
        <h2>{t.home.recent}</h2>
        {record.games > 0 && (
          <span className="muted">
            {t.common.games(record.games)}
            {t.history.winsSuffix(formatPercent(record.winRate))}
          </span>
        )}
      </div>
      {games.length === 0 ? (
        <Empty>
          {t.home.noGames} <Link to="/mazos">{t.nav.decks}</Link>
        </Empty>
      ) : (
        <>
          <div className="table-scroll">
            <GamesTable games={games.slice(0, RECENT_GAMES)} />
          </div>
          <p className="home-all">
            <Link to="/partidas">{t.home.seeAll}</Link>
          </p>
        </>
      )}
    </section>
  );
}
