// Lo que ya no hace falta guardar.

import { and, eq, lt } from 'drizzle-orm';
import type { Db } from './client';
import { session, user, verification } from './schema';

const DAY = 24 * 60 * 60 * 1000;

/**
 * Borra las sesiones y los códigos caducados, y las cuentas que nadie confirmó en un día: si no, quien
 * se registrase con el correo de otra persona se quedaría con él.
 */
export async function cleanUp(db: Db, now = new Date()): Promise<void> {
  await db.delete(session).where(lt(session.expiresAt, now));
  await db.delete(verification).where(lt(verification.expiresAt, now));
  await db
    .delete(user)
    .where(and(eq(user.emailVerified, false), lt(user.createdAt, new Date(now.getTime() - DAY))));
}
