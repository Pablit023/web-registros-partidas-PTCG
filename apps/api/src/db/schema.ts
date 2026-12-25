// Tablas de la base de datos. Al cambiarlas, crea la migración con `pnpm db:generate`.

import type { CardCondition, CardLanguage, CardVariant } from '@pokehub/domain/collection';
import type { Visibility } from '@pokehub/domain/social';
import type { AccountSettings } from '@pokehub/domain/sync';
import type { DeckCard, GameResult, GameStatus, KeyCard, PrizeCard } from '@pokehub/domain/types';
import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

const createdAt = timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const updatedAt = timestamp('updated_at', { withTimezone: true }).notNull().defaultNow();

// Cuentas y sesiones. Las maneja Better Auth (src/auth): los nombres de las propiedades son los suyos.

export const user = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  /** Better Auth exige un nombre: es el mismo que el de usuario. */
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  /** En minúsculas, para que no haya dos que solo cambien en eso. */
  username: text('username').notNull().unique(),
  /** El nombre de usuario tal como lo escribió la persona. */
  displayUsername: text('display_username').notNull(),
  createdAt,
  updatedAt,
});

export const session = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    token: text('token').notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt,
    updatedAt,
  },
  (t) => [index('sessions_user_idx').on(t.userId)],
);

export const account = pgTable(
  'accounts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
    scope: text('scope'),
    /** Resumen scrypt de la contraseña, nunca la contraseña. */
    password: text('password'),
    createdAt,
    updatedAt,
  },
  (t) => [index('accounts_user_idx').on(t.userId)],
);

export const verification = pgTable(
  'verifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt,
    updatedAt,
  },
  (t) => [index('verifications_identifier_idx').on(t.identifier)],
);

// Datos de cada cuenta. La clave de todas las tablas empieza por el dueño, así que dos personas pueden
// tener el mismo id sin pisarse y ninguna consulta puede olvidarse de decir de quién son los datos.

const ownerId = uuid('owner_id')
  .notNull()
  .references(() => user.id, { onDelete: 'cascade' });
const moment = (name: string) => timestamp(name, { withTimezone: true, mode: 'string' });

/** Una fila por cuenta: sus ajustes y cuántos cambios lleva, para saber si la web está al día. */
export const accountState = pgTable('account_state', {
  ownerId: uuid('owner_id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  revision: integer('revision').notNull().default(0),
  settings: jsonb('settings').$type<AccountSettings>().notNull(),
});

export const decks = pgTable(
  'decks',
  {
    ownerId,
    id: uuid('id').notNull(),
    name: text('name').notNull(),
    cards: jsonb('cards').$type<DeckCard[]>().notNull(),
    isCurrent: boolean('is_current').notNull(),
    icons: jsonb('icons').$type<string[]>(),
    createdAt: moment('created_at').notNull(),
    rawText: text('raw_text').notNull(),
  },
  (t) => [primaryKey({ columns: [t.ownerId, t.id] })],
);

export const archetypes = pgTable(
  'archetypes',
  {
    ownerId,
    id: uuid('id').notNull(),
    name: text('name').notNull(),
    keyCards: jsonb('key_cards').$type<KeyCard[]>().notNull(),
    icons: jsonb('icons').$type<string[]>(),
  },
  (t) => [primaryKey({ columns: [t.ownerId, t.id] })],
);

export const tournaments = pgTable(
  'tournaments',
  {
    ownerId,
    id: uuid('id').notNull(),
    name: text('name').notNull(),
    startedAt: moment('started_at').notNull(),
    finishedAt: moment('finished_at'),
    notes: text('notes').notNull(),
    placement: integer('placement'),
  },
  (t) => [primaryKey({ columns: [t.ownerId, t.id] })],
);

export const games = pgTable(
  'games',
  {
    ownerId,
    id: uuid('id').notNull(),
    playedAt: moment('played_at').notNull(),
    status: text('status').$type<GameStatus>().notNull(),
    /** Se queda aunque se borre el mazo: así sus partidas siguen juntas en las estadísticas. */
    deckId: uuid('deck_id'),
    deckName: text('deck_name').notNull(),
    prizes: jsonb('prizes').$type<PrizeCard[]>().notNull(),
    result: text('result').$type<GameResult>(),
    opponentName: text('opponent_name').notNull(),
    archetypeId: uuid('archetype_id'),
    detectedArchetypeId: uuid('detected_archetype_id'),
    wentFirst: boolean('went_first'),
    turns: integer('turns'),
    winReason: text('win_reason').notNull(),
    notes: text('notes').notNull(),
    log: text('log').notNull(),
    opponentCards: jsonb('opponent_cards').$type<string[]>().notNull(),
    tournamentId: uuid('tournament_id'),
    round: integer('round'),
  },
  (t) => [
    primaryKey({ columns: [t.ownerId, t.id] }),
    index('games_owner_played_idx').on(t.ownerId, t.playedAt),
  ],
);

/** Las fichas privadas de las personas con las que juega el dueño. No son cuentas. */
export const profiles = pgTable(
  'profiles',
  {
    ownerId,
    /** El nombre normalizado (ver profileId). */
    id: text('id').notNull(),
    username: text('username').notNull(),
    createdAt: moment('created_at').notNull(),
    isFriend: boolean('is_friend').notNull(),
    notes: text('notes'),
  },
  (t) => [primaryKey({ columns: [t.ownerId, t.id] })],
);

export const collection = pgTable(
  'collection',
  {
    ownerId,
    /** Sale de la carta y sus detalles (ver collectionId). */
    id: text('id').notNull(),
    cardId: text('card_id').notNull(),
    variant: text('variant').$type<CardVariant>().notNull(),
    language: text('language').$type<CardLanguage>().notNull(),
    condition: text('condition').$type<CardCondition>().notNull(),
    quantity: integer('quantity').notNull(),
    addedAt: moment('added_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.ownerId, t.id] })],
);

export const wants = pgTable(
  'wants',
  {
    ownerId,
    /** El de la carta en el catálogo. */
    id: text('id').notNull(),
    quantity: integer('quantity').notNull(),
    notes: text('notes').notNull(),
    addedAt: moment('added_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.ownerId, t.id] })],
);

// Relaciones entre cuentas.

/** Una fila por pareja, sea quien sea quien la pidió: `userA` es siempre el id menor. */
export const friendships = pgTable(
  'friendships',
  {
    userA: uuid('user_a')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    userB: uuid('user_b')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    requestedBy: uuid('requested_by')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accepted: boolean('accepted').notNull().default(false),
    createdAt,
  },
  (t) => [
    primaryKey({ columns: [t.userA, t.userB] }),
    index('friendships_user_b_idx').on(t.userB),
    check('friendships_order', sql`${t.userA} < ${t.userB}`),
    check('friendships_requester', sql`${t.requestedBy} in (${t.userA}, ${t.userB})`),
  ],
);

export const blocks = pgTable(
  'blocks',
  {
    blockerId: uuid('blocker_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    blockedId: uuid('blocked_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    createdAt,
  },
  (t) => [
    primaryKey({ columns: [t.blockerId, t.blockedId] }),
    index('blocks_blocked_idx').on(t.blockedId),
  ],
);

/** Qué deja ver cada cuenta. Sin fila valen los valores por defecto. */
export const privacy = pgTable('privacy', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  searchable: boolean('searchable').notNull().default(true),
  history: text('history').$type<Visibility>().notNull().default('private'),
  deck: text('deck').$type<Visibility>().notNull().default('private'),
  wants: text('wants').$type<Visibility>().notNull().default('private'),
  replays: text('replays').$type<Visibility>().notNull().default('private'),
});
