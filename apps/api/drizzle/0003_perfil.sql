ALTER TABLE "privacy" ADD COLUMN "history" text DEFAULT 'private' NOT NULL;--> statement-breakpoint
ALTER TABLE "privacy" ADD COLUMN "deck" text DEFAULT 'private' NOT NULL;