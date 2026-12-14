CREATE TABLE "academies" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"city" text NOT NULL,
	"state" text NOT NULL,
	"description" text NOT NULL,
	"license_types" text[] NOT NULL,
	"hero_image" text NOT NULL,
	"badge_tag" text,
	"is_verified" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"price_min_sen" integer NOT NULL,
	"price_max_sen" integer NOT NULL,
	"rating_avg" numeric(2, 1) NOT NULL,
	"rating_count" integer NOT NULL,
	"pass_rate_pct" smallint NOT NULL,
	"years_operating" smallint NOT NULL,
	"students_trained" integer NOT NULL,
	"days_to_first_lesson" smallint NOT NULL,
	CONSTRAINT "academies_name_length" CHECK (char_length(btrim("academies"."name")) BETWEEN 1 AND 160),
	CONSTRAINT "academies_city_length" CHECK (char_length(btrim("academies"."city")) BETWEEN 1 AND 100),
	CONSTRAINT "academies_state_length" CHECK (char_length(btrim("academies"."state")) BETWEEN 1 AND 100),
	CONSTRAINT "academies_description_not_empty" CHECK (char_length(btrim("academies"."description")) > 0),
	CONSTRAINT "academies_license_types_valid" CHECK (cardinality("academies"."license_types") > 0 AND "academies"."license_types" <@ ARRAY['PDL', 'CDL', 'Moto']::text[]),
	CONSTRAINT "academies_hero_image_local" CHECK ("academies"."hero_image" LIKE '/assets/%'),
	CONSTRAINT "academies_badge_tag_valid" CHECK ("academies"."badge_tag" IS NULL OR "academies"."badge_tag" IN ('popular', 'top_rated', 'best_price')),
	CONSTRAINT "academies_price_min_nonnegative" CHECK ("academies"."price_min_sen" >= 0),
	CONSTRAINT "academies_price_max_nonnegative" CHECK ("academies"."price_max_sen" >= 0),
	CONSTRAINT "academies_price_range_valid" CHECK ("academies"."price_min_sen" <= "academies"."price_max_sen"),
	CONSTRAINT "academies_rating_avg_valid" CHECK ("academies"."rating_avg" BETWEEN 0.0 AND 5.0),
	CONSTRAINT "academies_rating_count_nonnegative" CHECK ("academies"."rating_count" >= 0),
	CONSTRAINT "academies_pass_rate_valid" CHECK ("academies"."pass_rate_pct" BETWEEN 0 AND 100),
	CONSTRAINT "academies_years_operating_nonnegative" CHECK ("academies"."years_operating" >= 0),
	CONSTRAINT "academies_students_trained_nonnegative" CHECK ("academies"."students_trained" >= 0),
	CONSTRAINT "academies_days_to_first_lesson_nonnegative" CHECK ("academies"."days_to_first_lesson" >= 0)
);
--> statement-breakpoint
CREATE TABLE "academy_users" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"academy_id" bigint NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "academy_users_email_normalized" CHECK (char_length("academy_users"."email") <= 320 AND "academy_users"."email" = lower(btrim("academy_users"."email")) AND position('@' IN "academy_users"."email") > 1),
	CONSTRAINT "academy_users_password_argon2id" CHECK ("academy_users"."password_hash" LIKE '$argon2id$%')
);
--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"academy_id" bigint NOT NULL,
	"month" date NOT NULL,
	"student_name" text NOT NULL,
	"phone" text NOT NULL,
	"email" text NOT NULL,
	"license_type" text NOT NULL,
	"transmission" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bookings_month_first_day" CHECK ("bookings"."month" = date_trunc('month', "bookings"."month")::date),
	CONSTRAINT "bookings_student_name_length" CHECK (char_length(btrim("bookings"."student_name")) BETWEEN 1 AND 120),
	CONSTRAINT "bookings_phone_normalized" CHECK ("bookings"."phone" ~ '^\+?[0-9]{8,15}$'),
	CONSTRAINT "bookings_email_normalized" CHECK (char_length("bookings"."email") <= 320 AND "bookings"."email" = lower(btrim("bookings"."email")) AND position('@' IN "bookings"."email") > 1),
	CONSTRAINT "bookings_license_type_valid" CHECK ("bookings"."license_type" IN ('PDL', 'CDL', 'Moto')),
	CONSTRAINT "bookings_transmission_valid" CHECK ("bookings"."transmission" IN ('AUTO', 'MANUAL')),
	CONSTRAINT "bookings_status_valid" CHECK ("bookings"."status" IN ('pending', 'confirmed', 'rejected', 'cancelled'))
);
--> statement-breakpoint
CREATE TABLE "instructors" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"academy_id" bigint NOT NULL,
	"name" text NOT NULL,
	"initials" text NOT NULL,
	"rating_avg" numeric(2, 1) NOT NULL,
	"rating_count" integer NOT NULL,
	"years" smallint NOT NULL,
	"languages" text[] NOT NULL,
	"sort_order" smallint DEFAULT 0 NOT NULL,
	CONSTRAINT "instructors_name_length" CHECK (char_length(btrim("instructors"."name")) BETWEEN 1 AND 120),
	CONSTRAINT "instructors_initials_length" CHECK (char_length(btrim("instructors"."initials")) BETWEEN 1 AND 4),
	CONSTRAINT "instructors_rating_avg_valid" CHECK ("instructors"."rating_avg" BETWEEN 0.0 AND 5.0),
	CONSTRAINT "instructors_rating_count_nonnegative" CHECK ("instructors"."rating_count" >= 0),
	CONSTRAINT "instructors_years_nonnegative" CHECK ("instructors"."years" >= 0),
	CONSTRAINT "instructors_languages_not_empty" CHECK (cardinality("instructors"."languages") > 0)
);
--> statement-breakpoint
CREATE TABLE "monthly_slots" (
	"academy_id" bigint NOT NULL,
	"month" date NOT NULL,
	"capacity" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "monthly_slots_pkey" PRIMARY KEY("academy_id","month"),
	CONSTRAINT "monthly_slots_month_first_day" CHECK ("monthly_slots"."month" = date_trunc('month', "monthly_slots"."month")::date),
	CONSTRAINT "monthly_slots_capacity_nonnegative" CHECK ("monthly_slots"."capacity" >= 0)
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"token_hash" char(64) PRIMARY KEY NOT NULL,
	"academy_user_id" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "sessions_token_hash_hex" CHECK ("sessions"."token_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "sessions_expiry_after_creation" CHECK ("sessions"."expires_at" > "sessions"."created_at")
);
--> statement-breakpoint
ALTER TABLE "academy_users" ADD CONSTRAINT "academy_users_academy_id_academies_id_fk" FOREIGN KEY ("academy_id") REFERENCES "public"."academies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_academy_id_academies_id_fk" FOREIGN KEY ("academy_id") REFERENCES "public"."academies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instructors" ADD CONSTRAINT "instructors_academy_id_academies_id_fk" FOREIGN KEY ("academy_id") REFERENCES "public"."academies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "monthly_slots" ADD CONSTRAINT "monthly_slots_academy_id_academies_id_fk" FOREIGN KEY ("academy_id") REFERENCES "public"."academies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_academy_user_id_academy_users_id_fk" FOREIGN KEY ("academy_user_id") REFERENCES "public"."academy_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "academies_city_idx" ON "academies" USING btree ("city");--> statement-breakpoint
CREATE INDEX "academies_license_types_idx" ON "academies" USING gin ("license_types");--> statement-breakpoint
CREATE INDEX "academies_rating_idx" ON "academies" USING btree ("rating_avg" DESC NULLS LAST,"id");--> statement-breakpoint
CREATE INDEX "academies_created_at_idx" ON "academies" USING btree ("created_at" DESC NULLS LAST,"id");--> statement-breakpoint
CREATE UNIQUE INDEX "academy_users_email_unique" ON "academy_users" USING btree ("email");--> statement-breakpoint
CREATE INDEX "academy_users_academy_idx" ON "academy_users" USING btree ("academy_id");--> statement-breakpoint
CREATE INDEX "bookings_academy_month_status_idx" ON "bookings" USING btree ("academy_id","month","status");--> statement-breakpoint
CREATE INDEX "bookings_academy_created_idx" ON "bookings" USING btree ("academy_id","created_at" DESC NULLS LAST,"id");--> statement-breakpoint
CREATE INDEX "bookings_phone_idx" ON "bookings" USING btree ("phone");--> statement-breakpoint
CREATE INDEX "bookings_email_idx" ON "bookings" USING btree ("email");--> statement-breakpoint
CREATE INDEX "instructors_academy_order_idx" ON "instructors" USING btree ("academy_id","sort_order","id");--> statement-breakpoint
CREATE INDEX "sessions_user_idx" ON "sessions" USING btree ("academy_user_id");--> statement-breakpoint
CREATE INDEX "sessions_expires_idx" ON "sessions" USING btree ("expires_at");