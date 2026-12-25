import {
  PROFILE_PARTS,
  type ProfileViewer,
  type PublicProfile,
  type SharedDeck,
  type SharedHistory,
  type SharedReplay,
  type SharedWant,
  SHARED_GAMES,
  VISIBILITIES,
} from '@pokehub/domain/social';
import { type Pick, suggestedColumns, wideColumns } from '@pokehub/domain/picks';
import { formatPercent } from '@pokehub/domain/stats';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { DeckIcons } from '../../components/DeckIcons';
import { Empty, formatDay, ResultBadge } from '../../components/ui';
import { api, type ApiErrorCode, errorCode } from '../../data/api';
import { pickOf, useDeckMatching } from '../../data/deckCatalog';
import { savePrivacy, usePeople } from '../../data/people';
import { useSession } from '../../data/session';
import { useT } from '../../i18n';
import { WantGrid } from '../cards/WantGrid';
import { cardsImageLayout } from '../create/cardsImage';
import { useCardsImage } from '../create/useCardsImage';
import { ReplayGrid } from '../replays/ReplayGrid';
import { FriendActions } from './FriendsPage';
import { Segmented } from '../../components/Segmented';

const VIEWERS: ProfileViewer[] = ['me', 'friends', 'public'];

/** El perfil de una cuenta: el que diga la dirección (`/u/nombre`) o, sin ella, el tuyo. */
export function PublicProfilePage() {
  const { usuario } = useParams();
  const session = useSession();
  const me = session.state === 'signed-in' ? session.user.username : null;
  const username = usuario ?? me;
  if (username === null) return null;
  const isMe = me !== null && username.toLowerCase() === me.toLowerCase();
  return <Profile key={username} username={username} isMe={isMe} signedIn={me !== null} />;
}

function Profile({
  username,
  isMe,
  signedIn,
}: {
  username: string;
  isMe: boolean;
  signedIn: boolean;
}) {
  const t = useT();
  const [viewer, setViewer] = useState<ProfileViewer>('me');
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [error, setError] = useState<ApiErrorCode | null>(null);
  // Al cambiar una amistad o lo que se enseña, lo que se ve puede ser otra cosa.
  const people = usePeople();

  useEffect(() => {
    let current = true;
    const query = isMe ? `?as=${viewer}` : '';
    api<PublicProfile>('GET', `/users/${encodeURIComponent(username)}${query}`).then(
      (data) => {
        if (!current) return;
        setProfile(data);
        setError(null);
      },
      (e: unknown) => current && setError(errorCode(e)),
    );
    return () => {
      current = false;
    };
  }, [username, isMe, viewer, people]);

  if (error) {
    const missing = error === 'not_found' || error === 'invalid_data';
    return <Empty>{missing ? t.profile.notFound : t.errors[error]}</Empty>;
  }
  if (!profile) return null;

  const { history, replays, deck, wants, relation } = profile;
  return (
    <div className="profile">
      <header className="profile-head">
        <h1>{profile.username}</h1>
        {relation !== null && relation !== 'me' && (
          <FriendActions name={profile.username} relation={relation} />
        )}
        {!signedIn && (
          <Link className="button" to="/entrar" state={{ from: `/u/${profile.username}` }}>
            {t.profile.signInToAdd}
          </Link>
        )}
        {isMe && (
          <Segmented
            label={t.profile.previewLabel}
            options={VIEWERS.map((value) => ({ value, label: t.profile.viewers[value] }))}
            value={viewer}
            onChange={setViewer}
          />
        )}
      </header>
      <div className={isMe && viewer === 'me' ? 'split end-first' : undefined}>
        <div>
          {isMe && viewer === 'me' && !deck && (
            <section className="card">
              <h2>{t.profile.parts.deck}</h2>
              <p className="muted">{t.profile.noDeck}</p>
            </section>
          )}
          {deck && <DeckSection deck={deck} />}
          {wants && (wants.length > 0 || isMe) && <WantsSection wants={wants} />}
          {replays && replays.length > 0 && <ReplaysSection replays={replays} isMe={isMe} />}
          {history && <HistorySection history={history} />}
          {!deck && !history && !replays?.length && !wants?.length && (
            <Empty>{isMe ? t.profile.emptyPreview : t.profile.empty(profile.username)}</Empty>
          )}
        </div>
        {isMe && viewer === 'me' && (
          <div className="split-end">
            <PrivacySettings username={profile.username} />
          </div>
        )}
      </div>
    </div>
  );
}

/** Quién ve cada parte de tu perfil. */
function PrivacySettings({ username }: { username: string }) {
  const t = useT();
  const privacy = usePeople()?.privacy;
  if (!privacy) return null;
  const address = `${window.location.origin}/u/${username}`;
  return (
    <section className="card">
      <h2>{t.profile.visibility}</h2>
      <p className="muted">{t.profile.visibilityHelp}</p>
      <div className="visibility-rows">
        {PROFILE_PARTS.map((part) => (
          <Segmented
            key={part}
            label={t.profile.parts[part]}
            options={VISIBILITIES.map((value) => ({
              value,
              label: t.profile.visibilities[value],
            }))}
            value={privacy[part]}
            onChange={(value) => void savePrivacy({ [part]: value })}
          />
        ))}
      </div>
      <p className="muted">
        {t.profile.link} <Link to={`/u/${username}`}>{address}</Link>
      </p>
    </section>
  );
}

function DeckSection({ deck }: { deck: SharedDeck }) {
  const t = useT();
  const { matcher, failed } = useDeckMatching(deck.cards);
  const picks = useMemo(
    () => matcher && deck.cards.map((card) => pickOf(card, card.count, matcher)),
    [deck.cards, matcher],
  );
  return (
    <section className="card">
      <div className="card-title-row">
        <h2>{t.profile.parts.deck}</h2>
        <DeckIcons icons={deck.icons} label="" />
      </div>
      {picks && picks.length > 0 ? (
        <DeckPhoto deck={deck} picks={picks} />
      ) : failed || picks ? (
        <DeckList deck={deck} />
      ) : (
        <DrawingDeck deck={deck} />
      )}
    </section>
  );
}

const narrowScreen = window.matchMedia('(max-width: 720px)');

/** Apaisada en el ordenador; en el móvil, con menos columnas para que las cartas se vean. */
const deckColumns = (cards: number) =>
  (narrowScreen.matches ? suggestedColumns : wideColumns)(cards);

/** El hueco de la imagen, para que lo de debajo no salte cuando llegue. */
function DrawingDeck({ deck }: { deck: SharedDeck }) {
  const t = useT();
  const cards = deck.cards.length;
  const { width, height } = cardsImageLayout(cards, deckColumns(cards), deck.name);
  return (
    <p className="deck-photo muted" role="status" style={{ aspectRatio: `${width} / ${height}` }}>
      {t.create.drawing}
    </p>
  );
}

/** El mazo en una imagen, hecha como las de la sección Imágenes. */
function DeckPhoto({ deck, picks }: { deck: SharedDeck; picks: Pick[] }) {
  const t = useT();
  const columns = useMemo(() => deckColumns(picks.length), [picks.length]);
  const { image, failed } = useCardsImage({
    picks,
    columns,
    title: deck.name,
    showQuantities: true,
    brand: t.nav.brand,
    photoSize: 'low.webp',
  });
  if (failed) return <DeckList deck={deck} />;
  if (!image) return <DrawingDeck deck={deck} />;
  const list = picks.map((pick) => `${pick.quantity} ${pick.name}`).join(', ');
  return <img className="deck-photo" src={image.url} alt={`${deck.name}: ${list}`} />;
}

/** El mazo escrito, para cuando no se puede hacer la imagen. */
function DeckList({ deck }: { deck: SharedDeck }) {
  return (
    <>
      <h3>{deck.name}</h3>
      <ul className="shared-cards">
        {deck.cards.map((card) => (
          <li key={`${card.set}|${card.number}|${card.name}`}>
            {card.count} {card.name}{' '}
            <span className="muted">
              {card.set} {card.number}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

function WantsSection({ wants }: { wants: SharedWant[] }) {
  const t = useT();
  return (
    <section className="card">
      <div className="card-title-row">
        <h2>{t.profile.parts.wants}</h2>
        {wants.length > 0 && <span className="muted">{t.wants.cards(wants.length)}</span>}
      </div>
      {wants.length === 0 ? <p className="muted">{t.wants.none}</p> : <WantGrid wants={wants} />}
    </section>
  );
}

/** Cuántas repeticiones salen en un perfil sin pedir más. */
const FEW_REPLAYS = 4;

function ReplaysSection({ replays, isMe }: { replays: SharedReplay[]; isMe: boolean }) {
  const t = useT();
  const [all, setAll] = useState(false);
  // Las de uno mismo se abren con el nombre del rival; las de otra persona, desde su perfil.
  const entries = (all ? replays : replays.slice(0, FEW_REPLAYS)).map((replay) => ({
    ...replay,
    who: '',
    to: isMe ? `/repeticiones/${replay.id}` : `/u/${replay.owner}/repeticiones/${replay.id}`,
  }));
  return (
    <section className="card">
      <div className="card-title-row">
        <h2>{t.profile.parts.replays}</h2>
        {!all && replays.length > FEW_REPLAYS && (
          <button className="link" onClick={() => setAll(true)}>
            {t.replay.showAll(replays.length)}
          </button>
        )}
      </div>
      <ReplayGrid entries={entries} />
    </section>
  );
}

function HistorySection({ history }: { history: SharedHistory }) {
  const t = useT();
  const { wins, losses, ties, games } = history;
  const total = wins + losses + ties;
  return (
    <section className="card">
      <div className="card-title-row">
        <h2>{t.profile.parts.history}</h2>
        {total > 0 && (
          <span className="muted">
            {t.common.games(total)}
            {t.history.winsSuffix(formatPercent(wins / total))}
          </span>
        )}
      </div>
      {games.length === 0 ? (
        <p className="muted">{t.profile.noGames}</p>
      ) : (
        <div className="table-scroll">
          <table className="table static">
            <thead>
              <tr>
                <th>{t.common.date}</th>
                <th>{t.gamesTable.result}</th>
                <th>{t.profile.theirDeck}</th>
                <th>{t.common.opponentDeck}</th>
                <th>{t.gamesTable.turnOrder}</th>
                <th>{t.common.turns}</th>
              </tr>
            </thead>
            <tbody>
              {games.map((game, index) => (
                <tr key={index}>
                  <td>{formatDay(game.playedAt)}</td>
                  <td>
                    <ResultBadge result={game.result} />
                  </td>
                  <td>
                    <DeckIcons icons={game.deckIcons} label={game.deckName} />
                  </td>
                  <td>
                    <DeckIcons
                      icons={game.opponentDeck?.icons ?? []}
                      label={game.opponentDeck?.name ?? t.common.unknown}
                    />
                  </td>
                  <td>
                    {game.wentFirst === null
                      ? '—'
                      : game.wentFirst
                        ? t.gamesTable.first
                        : t.gamesTable.second}
                  </td>
                  <td>{game.turns ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {total > SHARED_GAMES && <p className="muted">{t.profile.latest(SHARED_GAMES)}</p>}
    </section>
  );
}
