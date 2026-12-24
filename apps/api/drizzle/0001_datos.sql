CREATE TABLE "account_state" (
	"owner_id" uuid PRIMARY KEY NOT NULL,
	"revision" integer DEFAULT 0 NOT NULL,
	"settings" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "archetypes" (
	"owner_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"name" text NOT NULL,
	"key_cards" jsonb NOT NULL,
	"icons" jsonb,
	CONSTRAINT "archetypes_owner_id_id_pk" PRIMARY KEY("owner_id","id")
);
--> statement-breakpoint
CREATE TABLE "decks" (
	"owner_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"name" text NOT NULL,
	"cards" jsonb NOT NULL,
	"is_current" boolean NOT NULL,
	"icons" jsonb,
	"created_at" timestamp with time zone NOT NULL,
	"raw_text" text NOT NULL,
	CONSTRAINT "decks_owner_id_id_pk" PRIMARY KEY("owner_id","id")
);
--> statement-breakpoint
CREATE TABLE "games" (
	"owner_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"played_at" timestamp with time zone NOT NULL,
	"status" text NOT NULL,
	"deck_id" uuid,
	"deck_name" text NOT NULL,
	"prizes" jsonb NOT NULL,
	"result" text,
	"opponent_name" text NOT NULL,
	"archetype_id" uuid,
	"detected_archetype_id" uuid,
	"went_first" boolean,
	"turns" integer,
	"win_reason" text NOT NULL,
	"notes" text NOT NULL,
	"log" text NOT NULL,
	"opponent_cards" jsonb NOT NULL,
	"tournament_id" uuid,
	"round" integer,
	CONSTRAINT "games_owner_id_id_pk" PRIMARY KEY("owner_id","id")
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"owner_id" uuid NOT NULL,
	"id" text NOT NULL,
	"username" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"is_friend" boolean NOT NULL,
	"notes" text,
	CONSTRAINT "profiles_owner_id_id_pk" PRIMARY KEY("owner_id","id")
);
--> statement-breakpoint
CREATE TABLE "tournaments" (
	"owner_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"name" text NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"finished_at" timestamp with time zone,
	"notes" text NOT NULL,
	"placement" integer,
	CONSTRAINT "tournaments_owner_id_id_pk" PRIMARY KEY("owner_id","id")
);
--> statement-breakpoint
ALTER TABLE "account_state" ADD CONSTRAINT "account_state_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "archetypes" ADD CONSTRAINT "archetypes_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "decks" ADD CONSTRAINT "decks_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tournaments" ADD CONSTRAINT "tournaments_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "games_owner_played_idx" ON "games" USING btree ("owner_id","played_at");