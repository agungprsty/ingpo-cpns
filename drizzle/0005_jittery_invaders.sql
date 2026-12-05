CREATE TABLE "tryout_answers" (
	"attempt_id" uuid NOT NULL,
	"question_id" integer NOT NULL,
	"option_id" text,
	"first_option_id" text,
	"flagged" boolean DEFAULT false NOT NULL,
	"seq" bigint NOT NULL,
	"time_ms" integer DEFAULT 0 NOT NULL,
	"answered_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tryout_answers_attempt_id_question_id_pk" PRIMARY KEY("attempt_id","question_id")
);
--> statement-breakpoint
CREATE TABLE "tryout_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"package_id" integer NOT NULL,
	"user_id" uuid NOT NULL,
	"mode" text DEFAULT 'sim' NOT NULL,
	"duration_sec" integer,
	"attempt_no" integer DEFAULT 1 NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deadline" timestamp with time zone,
	"submitted_at" timestamp with time zone,
	"status" text DEFAULT 'active' NOT NULL,
	"twk" integer,
	"tiu" integer,
	"tkp" integer,
	"total" integer,
	"twk_sec" integer,
	"tiu_sec" integer,
	"tkp_sec" integer,
	"breakdown" jsonb,
	"blur_count" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tryout_packages" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"kind" text DEFAULT 'sim' NOT NULL,
	"duration_sec" integer DEFAULT 6000 NOT NULL,
	"question_codes" text[] NOT NULL,
	"status" text DEFAULT 'published' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tryout_packages_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "tryout_questions" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"subtest" text NOT NULL,
	"sub_materi" text NOT NULL,
	"stem" text NOT NULL,
	"media" text,
	"media_alt" text,
	"options" jsonb NOT NULL,
	"explanation" text NOT NULL,
	"difficulty" integer DEFAULT 2 NOT NULL,
	"source" text,
	"status" text DEFAULT 'published' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tryout_questions_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "user_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"display_name" text NOT NULL,
	"jurusan" text,
	"target_jenis" text DEFAULT 'UMUM' NOT NULL,
	"target_instansi" text,
	"consent_version" text NOT NULL,
	"consent_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_login_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "tryout_answers" ADD CONSTRAINT "tryout_answers_attempt_id_tryout_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."tryout_attempts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tryout_answers" ADD CONSTRAINT "tryout_answers_question_id_tryout_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."tryout_questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tryout_attempts" ADD CONSTRAINT "tryout_attempts_package_id_tryout_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."tryout_packages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tryout_attempts" ADD CONSTRAINT "tryout_attempts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_sessions" ADD CONSTRAINT "user_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "tryout_attempts_active_user_pkg_idx" ON "tryout_attempts" USING btree ("user_id","package_id") WHERE "tryout_attempts"."status" = 'active';--> statement-breakpoint
CREATE INDEX "tryout_attempts_user_hist_idx" ON "tryout_attempts" USING btree ("user_id","submitted_at");--> statement-breakpoint
CREATE INDEX "tryout_attempts_rank_idx" ON "tryout_attempts" USING btree ("package_id","total","tkp","tiu","twk") WHERE "tryout_attempts"."attempt_no" = 1 AND "tryout_attempts"."status" <> 'active';--> statement-breakpoint
CREATE INDEX "tryout_questions_subtest_status_index" ON "tryout_questions" USING btree ("subtest","status");--> statement-breakpoint
CREATE INDEX "user_sessions_user_id_index" ON "user_sessions" USING btree ("user_id");