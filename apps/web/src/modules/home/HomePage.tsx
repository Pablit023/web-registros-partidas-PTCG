import { Link } from 'react-router';
import { formatPercent, overall } from '@pokehub/domain/stats';
import { GamesTable } from '../../components/GamesTable';
import { SectionIcon } from '../../components/SectionIcon';
import { Empty } from '../../components/ui';
import { useGames, usePlayerName } from '../../data/hooks';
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
      <RecentGames />
    </>
  );
}

function SectionCard({ section }: { section: Section }) {
  const t = useT();
  const [main] = section.links;
  const name = t.nav.groups[section.id];
  return (
    <article className={`hub-card hub-${section.id}${main ? '' : ' soon'}`}>
      <span className="hub-icon">
        <SectionIcon id={section.id} />
      </span>
      <h2>
        {main ? (
          <Link to={main.to} className="hub-main">
            {name}
          </Link>
        ) : (
          name
        )}
      </h2>
      <p className="muted">{t.home.about[section.id]}</p>
      {main ? (
        section.links.length > 1 && (
          <ul className="hub-links">
            {section.links.map((link) => (
              <li key={link.to}>
                <Link to={link.to}>{t.nav[link.label]}</Link>
              </li>
            ))}
          </ul>
        )
      ) : (
        <span className="badge badge-pending">{t.home.soon}</span>
      )}
    </article>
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
