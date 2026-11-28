CREATE TABLE "formasi" (
	"id" uuid PRIMARY KEY NOT NULL,
	"event_id" uuid NOT NULL,
	"nama_event" text NOT NULL,
	"instansi" text NOT NULL,
	"instansi_slug" text NOT NULL,
	"jenis_pengadaan" text NOT NULL,
	"jenis_formasi" text NOT NULL,
	"jabatan_kode" text NOT NULL,
	"nama_jabatan" text NOT NULL,
	"lokasi_formasi" text NOT NULL,
	"pendidikan" text[] DEFAULT '{}' NOT NULL,
	"group_pendidikan" text[] DEFAULT '{}' NOT NULL,
	"jumlah" integer NOT NULL,
	"usia_min" integer,
	"usia_max" integer,
	"penghasilan_min" bigint,
	"penghasilan_max" bigint,
	"is_butuh_str" boolean,
	"is_disabilitas" boolean,
	"jobdesc" text,
	"persyaratan" jsonb NOT NULL,
	"raw" jsonb NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scrape_runs" (
	"id" serial PRIMARY KEY NOT NULL,
	"source" text NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"status" text NOT NULL,
	"fetched" integer,
	"inserted" integer,
	"updated" integer,
	"deactivated" integer,
	"error" text
);
--> statement-breakpoint
CREATE INDEX "formasi_instansi_slug_index" ON "formasi" USING btree ("instansi_slug");--> statement-breakpoint
CREATE INDEX "formasi_lokasi_formasi_index" ON "formasi" USING btree ("lokasi_formasi");--> statement-breakpoint
CREATE INDEX "formasi_pendidikan_index" ON "formasi" USING gin ("pendidikan");