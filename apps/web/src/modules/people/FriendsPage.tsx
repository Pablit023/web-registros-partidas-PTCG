import { type Person, type Relation, SEARCH_MIN } from '@pokehub/domain/social';
import { type ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Empty, PageHeader } from '../../components/ui';
import { type ApiErrorCode, errorCode } from '../../data/api';
import {
  acceptFriend,
  blockPerson,
  removeFriend,
  requestFriend,
  savePrivacy,
  searchPeople,
  unblockPerson,
  usePeople,
} from '../../data/people';
import { getMessages, useT } from '../../i18n';

const SEARCH_DELAY_MS = 300;

/** Tus amigos con cuenta: buscarlos, contestar solicitudes, bloquear y que te encuentren o no. */
export function FriendsPage() {
  const t = useT();
  const people = usePeople();
  if (!people) return null;
  const { friends, received, sent, blocked, privacy } = people;

  return (
    <>
      <PageHeader title={t.nav.friends} />
      <p className="muted">{t.friends.intro}</p>
      <div className="split">
        <div>
          <PeopleList title={t.friends.received} names={received} relation="received" />
          <PeopleList title={t.friends.mine} names={friends} relation="friends">
            <Empty>{t.friends.none}</Empty>
          </PeopleList>
          <PeopleList title={t.friends.sent} names={sent} relation="sent" />
          {blocked.length > 0 && (
            <section className="card">
              <h2>{t.friends.blocked}</h2>
              <ul className="people">
                {blocked.map((name) => (
                  <li key={name}>
                    <span className="person-name">{name}</span>
                    <button onClick={() => void unblockPerson(name)}>{t.friends.unblock}</button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <div className="split-end">
          <Search relationOf={(name) => relationIn(people, name)} />
          <section className="card">
            <label className="toggle">
              <input
                type="checkbox"
                role="switch"
                checked={privacy.searchable}
                onChange={() => void savePrivacy({ searchable: !privacy.searchable })}
              />
              <span className="toggle-track" aria-hidden="true" />
              {t.friends.searchable}
            </label>
            <p className="muted">{t.friends.searchableHelp}</p>
          </section>
        </div>
      </div>
    </>
  );
}

function relationIn(
  { friends, received, sent }: { friends: string[]; received: string[]; sent: string[] },
  name: string,
): Relation {
  if (friends.includes(name)) return 'friends';
  if (received.includes(name)) return 'received';
  return sent.includes(name) ? 'sent' : 'none';
}

/** Una lista de personas. Vacía no sale, salvo que tenga algo que decir (`children`). */
function PeopleList({
  title,
  names,
  relation,
  children,
}: {
  title: string;
  names: string[];
  relation: Relation;
  children?: ReactNode;
}) {
  if (names.length === 0 && !children) return null;
  return (
    <section className="card">
      <h2>{title}</h2>
      {names.length === 0 ? (
        children
      ) : (
        <ul className="people">
          {names.map((name) => (
            <PersonRow key={name} name={name} relation={relation} />
          ))}
        </ul>
      )}
    </section>
  );
}

function PersonRow({ name, relation }: { name: string; relation: Relation }) {
  return (
    <li>
      <Link to={`/u/${name}`} className="person-name">
        {name}
      </Link>
      <FriendActions name={name} relation={relation} />
    </li>
  );
}

/** Lo que se puede hacer con una persona, según lo que sea para ti. */
export function FriendActions({ name, relation }: { name: string; relation: Relation }) {
  const t = useT();

  function confirmRemove() {
    if (window.confirm(getMessages().friends.confirmRemove(name))) void removeFriend(name);
  }
  function confirmBlock() {
    if (window.confirm(getMessages().friends.confirmBlock(name))) void blockPerson(name);
  }

  return (
    <span className="person-actions">
      {relation === 'none' && (
        <button className="primary" onClick={() => void requestFriend(name)}>
          {t.friends.add}
        </button>
      )}
      {relation === 'received' && (
        <>
          <button className="primary" onClick={() => void acceptFriend(name)}>
            {t.friends.accept}
          </button>
          <button onClick={() => void removeFriend(name)}>{t.friends.reject}</button>
        </>
      )}
      {relation === 'sent' && (
        <button onClick={() => void removeFriend(name)}>{t.friends.cancel}</button>
      )}
      {relation === 'friends' && <button onClick={confirmRemove}>{t.friends.remove}</button>}
      <button className="danger" onClick={confirmBlock}>
        {t.friends.block}
      </button>
    </span>
  );
}

function Search({ relationOf }: { relationOf: (name: string) => Relation }) {
  const t = useT();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<{ query: string; people: Person[] } | null>(null);
  const [error, setError] = useState<ApiErrorCode | null>(null);
  const text = query.trim();
  const enough = text.length >= SEARCH_MIN;

  useEffect(() => {
    if (!enough) return;
    // Si se sigue escribiendo, la respuesta de lo anterior ya no vale.
    let current = true;
    const timer = setTimeout(() => {
      searchPeople(text).then(
        (people) => {
          if (!current) return;
          setResults({ query: text, people });
          setError(null);
        },
        (e: unknown) => current && setError(errorCode(e)),
      );
    }, SEARCH_DELAY_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [text, enough]);

  return (
    <section className="card">
      <h2>{t.friends.search}</h2>
      <input
        className="search"
        type="search"
        value={query}
        maxLength={20}
        autoComplete="off"
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t.friends.placeholder}
        aria-label={t.friends.search}
      />
      {error && (
        <p className="warning" role="alert">
          {t.errors[error]}
        </p>
      )}
      {enough && results && (
        <div aria-live="polite">
          {results.people.length === 0 && results.query === text && (
            <p className="muted">{t.friends.nobody}</p>
          )}
          <ul className="people">
            {results.people.map(({ username }) => (
              <PersonRow key={username} name={username} relation={relationOf(username)} />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
