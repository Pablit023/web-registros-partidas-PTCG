CREATE TABLE "wants" (
	"owner_id" uuid NOT NULL,
	"id" text NOT NULL,
	"quantity" integer NOT NULL,
	"notes" text NOT NULL,
	"added_at" timestamp with time zone NOT NULL,
	CONSTRAINT "wants_owner_id_id_pk" PRIMARY KEY("owner_id","id")
);
--> statement-breakpoint
ALTER TABLE "privacy" ADD COLUMN "wants" text DEFAULT 'private' NOT NULL;--> statement-breakpoint
ALTER TABLE "wants" ADD CONSTRAINT "wants_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;