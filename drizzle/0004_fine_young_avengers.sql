CREATE TABLE "pelamar_snapshots" (
	"id" serial PRIMARY KEY NOT NULL,
	"as_of" timestamp with time zone NOT NULL,
	"as_of_label" text NOT NULL,
	"instansi" text NOT NULL,
	"pelamar" integer NOT NULL,
	"submit" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "pelamar_snapshots_as_of_index" ON "pelamar_snapshots" USING btree ("as_of");--> statement-breakpoint
CREATE UNIQUE INDEX "pelamar_snapshots_as_of_instansi_index" ON "pelamar_snapshots" USING btree ("as_of","instansi");