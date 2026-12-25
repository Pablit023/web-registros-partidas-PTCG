// Qué puede ver una persona de otra.

import {
  PROFILE_PARTS,
  type ProfilePart,
  type ProfileViewer,
  type PublicProfile,
  type Visibility,
} from '@pokehub/domain/social';
import { and, eq } from 'drizzle-orm';
import type { Db } from '../db/client';
import { user } from '../db/schema';
import { notFound } from '../http/errors';
import { readPrivacy, readRelation } from './people';

/** Quién mira: tú, un amigo o cualquiera. Cada uno ve lo suyo y lo de los siguientes. */
const CAN_SEE: Record<ProfileViewer, Visibility[]> = {
  me: ['private', 'friends', 'public'],
  friends: ['friends', 'public'],
  public: ['public'],
};

interface Access {
  owner: { id: string; username: string };
  relation: PublicProfile['relation'];
  /** Si quien mira puede ver una parte. */
  sees: (part: ProfilePart) => boolean;
}

/**
 * Qué puede ver `viewerId` (null si no ha entrado) de la cuenta `username`. Es la única puerta a los
 * datos de otra persona: si no hay nada que enseñar, responde como si no existiera.
 */
export async function readAccess(
  db: Db,
  username: string,
  viewerId: string | null,
  as?: ProfileViewer,
): Promise<Access> {
  const [owner] = await db
    .select({ id: user.id, username: user.displayUsername })
    .from(user)
    .where(and(eq(user.username, username.toLowerCase()), eq(user.emailVerified, true)));
  if (!owner) throw notFound();

  const isMe = owner.id === viewerId;
  const link = viewerId === null || isMe ? null : await readRelation(db, viewerId, owner.id);
  if (link?.blocked) throw notFound();
  const viewer = isMe ? (as ?? 'me') : link?.relation === 'friends' ? 'friends' : 'public';

  const privacy = await readPrivacy(db, owner.id);
  const sees = (part: ProfilePart) => CAN_SEE[viewer].includes(privacy[part]);
  const known = isMe || (link !== null && link.relation !== 'none');
  // Quien no quiere que lo encuentren y no enseña nada tampoco se descubre probando nombres.
  if (!privacy.searchable && !known && !PROFILE_PARTS.some(sees)) throw notFound();

  return { owner, relation: isMe ? 'me' : (link?.relation ?? null), sees };
}
