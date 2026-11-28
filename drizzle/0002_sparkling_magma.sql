CREATE TABLE "events" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	"type" text NOT NULL,
	"path" text NOT NULL,
	"visitor" text NOT NULL,
	"device" text NOT NULL,
	"ref" text,
	"target" text,
	"label" text,
	"instansi" text,
	"jurusan" text
);
--> statement-breakpoint
CREATE INDEX "events_ts_index" ON "events" USING btree ("ts");--> statement-breakpoint
CREATE INDEX "events_type_ts_index" ON "events" USING btree ("type","ts");