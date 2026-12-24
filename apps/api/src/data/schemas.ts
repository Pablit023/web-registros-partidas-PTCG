// Qué forma tienen que tener los datos de una cuenta. Lo que no esté aquí se descarta, y todo tiene un
// tamaño máximo.

import {
  CARD_CONDITIONS,
  CARD_LANGUAGES,
  CARD_VARIANTS,
  collectionId,
  type CollectionItem,
  MAX_QUANTITY,
} from '@pokehub/domain/collection';
import { profileId } from '@pokehub/domain/profiles';
import { FONT_SIZES, FONTS, LANGUAGES, THEMES } from '@pokehub/domain/settings';
import {
  type AccountSettings,
  MAX_CHANGES,
  TABLE_NAMES,
  type TableName,
} from '@pokehub/domain/sync';
import type { Archetype, Deck, Game, Profile, Tournament } from '@pokehub/domain/types';
import { type Want, WANT_NOTES_MAX } from '@pokehub/domain/wants';
import { z } from 'zod';
import { MAX_ROWS } from './store';

// PostgreSQL no admite el carácter nulo dentro de un texto.
const text = (max: number) =>
  z
    .string()
    .max(max)
    .refine((value) => !value.includes('\0'));
const name = text(200);
const date = z.iso.datetime({ offset: true });
const count = z.number().int().min(0).max(10_000);
const icons = z.array(text(64)).max(10);

const card = z.object({
  name,
  set: text(20),
  number: text(20),
  logName: name.optional(),
});

export const deckSchema = z.object({
  id: z.uuid(),
  name,
  cards: z
    .array(card.extend({ count, category: z.enum(['pokemon', 'trainer', 'energy']) }))
    .max(250),
  isCurrent: z.boolean(),
  icons: icons.optional(),
  createdAt: date,
  rawText: text(20_000),
}) satisfies z.ZodType<Deck>;

export const archetypeSchema = z.object({
  id: z.uuid(),
  name,
  keyCards: z.array(z.object({ name, weight: z.number().min(0).max(1000) })).max(100),
  icons: icons.optional(),
}) satisfies z.ZodType<Archetype>;

export const tournamentSchema = z.object({
  id: z.uuid(),
  name,
  startedAt: date,
  finishedAt: date.nullable(),
  notes: text(20_000),
  placement: z.number().int().min(1).max(1_000_000).nullish(),
}) satisfies z.ZodType<Tournament>;

export const gameSchema = z.object({
  id: z.uuid(),
  playedAt: date,
  status: z.enum(['in_progress', 'finished']),
  deckId: z.uuid().nullable(),
  deckName: name,
  prizes: z.array(card.extend({ taken: z.boolean() })).max(20),
  result: z.enum(['win', 'loss', 'tie']).nullable(),
  opponentName: text(100),
  archetypeId: z.uuid().nullable(),
  detectedArchetypeId: z.uuid().nullable(),
  wentFirst: z.boolean().nullable(),
  turns: count.nullable(),
  winReason: name,
  notes: text(20_000),
  log: text(300_000),
  opponentCards: z.array(name).max(500),
  tournamentId: z.uuid().nullish(),
  round: count.nullish(),
}) satisfies z.ZodType<Game>;

export const profileSchema = z
  .object({
    id: text(100).min(1),
    username: text(100),
    createdAt: date,
    isFriend: z.boolean().optional(),
    notes: text(20_000).optional(),
  })
  .refine((profile) => profile.id === profileId(profile.username)) satisfies z.ZodType<Profile>;

/** El id de una carta en TCGdex, como "sv06-130" o "swsh12.5-153". */
export const cardIdSchema = z
  .string()
  .max(40)
  .regex(/^[\w.!?%-]+$/);

export const collectionSchema = z
  .object({
    id: text(100),
    cardId: cardIdSchema,
    variant: z.enum(CARD_VARIANTS),
    language: z.enum(CARD_LANGUAGES),
    condition: z.enum(CARD_CONDITIONS),
    quantity: z.number().int().min(1).max(MAX_QUANTITY),
    addedAt: date,
  })
  .refine((item) => item.id === collectionId(item)) satisfies z.ZodType<CollectionItem>;

export const wantSchema = z.object({
  id: cardIdSchema,
  quantity: z.number().int().min(1).max(MAX_QUANTITY),
  notes: text(WANT_NOTES_MAX),
  addedAt: date,
}) satisfies z.ZodType<Want>;

export const settingsSchema = z.object({
  playerName: text(50).min(1),
  activeTournamentId: z.uuid().nullish(),
  language: z.enum(LANGUAGES).nullish(),
  theme: z.enum(THEMES).nullish(),
  sound: z.boolean().nullish(),
  soundVolume: z.number().min(0).max(1).nullish(),
  font: z.enum(FONTS).nullish(),
  fontSize: z.enum(FONT_SIZES).nullish(),
}) satisfies z.ZodType<AccountSettings>;

export const TABLE_SCHEMAS = {
  decks: deckSchema,
  archetypes: archetypeSchema,
  tournaments: tournamentSchema,
  games: gameSchema,
  profiles: profileSchema,
  collection: collectionSchema,
  wants: wantSchema,
};

const put = z.discriminatedUnion('table', [
  z.object({ op: z.literal('put'), table: z.literal('decks'), value: deckSchema }),
  z.object({ op: z.literal('put'), table: z.literal('archetypes'), value: archetypeSchema }),
  z.object({ op: z.literal('put'), table: z.literal('tournaments'), value: tournamentSchema }),
  z.object({ op: z.literal('put'), table: z.literal('games'), value: gameSchema }),
  z.object({ op: z.literal('put'), table: z.literal('profiles'), value: profileSchema }),
  z.object({ op: z.literal('put'), table: z.literal('collection'), value: collectionSchema }),
  z.object({ op: z.literal('put'), table: z.literal('wants'), value: wantSchema }),
]);

export const tableName = z.enum(TABLE_NAMES);
export const rowId = text(100).min(1);

export const changesSchema = z
  .array(
    z.discriminatedUnion('op', [
      put,
      z.object({ op: z.literal('delete'), table: tableName, id: rowId }),
      z.object({ op: z.literal('settings'), value: settingsSchema.partial() }),
    ]),
  )
  .min(1)
  .max(MAX_CHANGES);

const list = <T extends z.ZodType>(schema: T, table: TableName) =>
  z.array(schema).max(MAX_ROWS[table]);

export const importSchema = z.object({
  mode: z.enum(['replace', 'merge']),
  backup: z.object({
    app: z.literal('registro-partidas-ptcg'),
    version: z.literal(1),
    decks: list(deckSchema, 'decks'),
    games: list(gameSchema, 'games'),
    archetypes: list(archetypeSchema, 'archetypes'),
    tournaments: list(tournamentSchema, 'tournaments').default([]),
    profiles: list(profileSchema, 'profiles').default([]),
    collection: list(collectionSchema, 'collection').default([]),
    wants: list(wantSchema, 'wants').default([]),
    settings: z.array(settingsSchema).max(1).default([]),
  }),
});
