// Llevarse los datos de la cuenta y borrarla.

import type { AccountRecord } from '@pokehub/domain/social';
import { asc, eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import type { Db } from '../db/client';
import { session, user, verification } from '../db/schema';
import { notFound } from '../http/errors';
import { listPeople } from '../social/people';

/** Lo que se guarda de una cuenta aparte de sus datos de juego, que se piden en /me/data. */
async function readAccount(db: Db, id: string): Promise<AccountRecord> {
  const [[owner], sessions, people] = await Promise.all([
    db
      .select({ username: user.displayUsername, email: user.email, createdAt: user.createdAt })
      .from(user)
      .where(eq(user.id, id)),
    // Nunca el código de la sesión, que serviría para entrar.
    db
      .select({
        createdAt: session.createdAt,
        expiresAt: session.expiresAt,
        userAgent: session.userAgent,
      })
      .from(session)
      .where(eq(session.userId, id))
      .orderBy(asc(session.createdAt)),
    listPeople(db, id),
  ]);
  if (!owner) throw notFound();
  return {
    ...owner,
    createdAt: owner.createdAt.toISOString(),
    sessions: sessions.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
      expiresAt: row.expiresAt.toISOString(),
    })),
    people,
  };
}

/** Todas las tablas con dueño se borran con él (ver db/schema.ts). */
export async function deleteAccount(db: Db, id: string): Promise<void> {
  await db.transaction(async (tx) => {
    // Los códigos para cambiar la contraseña no apuntan a la cuenta con una clave: llevan su id.
    await tx.delete(verification).where(eq(verification.value, id));
    await tx.delete(user).where(eq(user.id, id));
  });
}

export async function accountRoutes(app: FastifyInstance, { db }: { db: Db }): Promise<void> {
  app.get('/account', (request) => readAccount(db, request.user.id));
}
