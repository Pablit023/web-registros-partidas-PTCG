CREATE TABLE "collection" (
	"owner_id" uuid NOT NULL,
	"id" text NOT NULL,
	"card_id" text NOT NULL,
	"variant" text NOT NULL,
	"language" text NOT NULL,
	"condition" text NOT NULL,
	"quantity" integer NOT NULL,
	"added_at" timestamp with time zone NOT NULL,
	CONSTRAINT "collection_owner_id_id_pk" PRIMARY KEY("owner_id","id")
);
--> statement-breakpoint
ALTER TABLE "collection" ADD CONSTRAINT "collection_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;