CREATE TABLE "messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"topik" text NOT NULL,
	"nama" text,
	"email" text NOT NULL,
	"formasi" text,
	"pesan" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"handled_at" timestamp with time zone
);
--> statement-breakpoint
CREATE INDEX "messages_created_at_index" ON "messages" USING btree ("created_at");