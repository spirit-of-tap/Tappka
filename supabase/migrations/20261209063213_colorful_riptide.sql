CREATE TABLE "project_member_essays" (
	"project_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"essay_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_member_essays_pkey" PRIMARY KEY("project_id","profile_id","essay_id")
);
--> statement-breakpoint
ALTER TABLE "project_member_essays" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "project_postmotorolas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"milestone" text NOT NULL,
	"occurred_on" date NOT NULL,
	"went_well" text,
	"went_badly" text,
	"learned" text,
	"do_better" text,
	"into_practice" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_postmotorolas_milestone_check" CHECK (char_length(btrim("project_postmotorolas"."milestone")) BETWEEN 1 AND 120),
	CONSTRAINT "project_postmotorolas_text_check" CHECK (("project_postmotorolas"."went_well" IS NULL OR char_length("project_postmotorolas"."went_well") <= 3000)
		AND ("project_postmotorolas"."went_badly" IS NULL OR char_length("project_postmotorolas"."went_badly") <= 3000)
		AND ("project_postmotorolas"."learned" IS NULL OR char_length("project_postmotorolas"."learned") <= 3000)
		AND ("project_postmotorolas"."do_better" IS NULL OR char_length("project_postmotorolas"."do_better") <= 3000)
		AND ("project_postmotorolas"."into_practice" IS NULL OR char_length("project_postmotorolas"."into_practice") <= 3000))
);
--> statement-breakpoint
ALTER TABLE "project_postmotorolas" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "project_member_reflections" ADD COLUMN "pre_learning_goals" text;--> statement-breakpoint
ALTER TABLE "project_member_reflections" ADD COLUMN "pre_theory" text;--> statement-breakpoint
ALTER TABLE "project_member_reflections" ADD COLUMN "pre_skills" text;--> statement-breakpoint
ALTER TABLE "project_member_reflections" ADD COLUMN "pre_success_criteria" text;--> statement-breakpoint
ALTER TABLE "project_member_essays" ADD CONSTRAINT "project_member_essays_member_fkey" FOREIGN KEY ("project_id","profile_id") REFERENCES "public"."project_members"("project_id","profile_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_member_essays" ADD CONSTRAINT "project_member_essays_essay_id_fkey" FOREIGN KEY ("essay_id") REFERENCES "public"."essays"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_postmotorolas" ADD CONSTRAINT "project_postmotorolas_member_fkey" FOREIGN KEY ("project_id","profile_id") REFERENCES "public"."project_members"("project_id","profile_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "project_member_essays_essay_idx" ON "project_member_essays" USING btree ("essay_id" uuid_ops);--> statement-breakpoint
CREATE INDEX "project_postmotorolas_member_idx" ON "project_postmotorolas" USING btree ("project_id" uuid_ops,"profile_id" uuid_ops,"occurred_on" date_ops);--> statement-breakpoint
ALTER TABLE "project_member_reflections" ADD CONSTRAINT "project_member_reflections_premotorola_check" CHECK (("project_member_reflections"."pre_learning_goals" IS NULL OR char_length("project_member_reflections"."pre_learning_goals") <= 3000)
		AND ("project_member_reflections"."pre_theory" IS NULL OR char_length("project_member_reflections"."pre_theory") <= 3000)
		AND ("project_member_reflections"."pre_skills" IS NULL OR char_length("project_member_reflections"."pre_skills") <= 3000)
		AND ("project_member_reflections"."pre_success_criteria" IS NULL OR char_length("project_member_reflections"."pre_success_criteria") <= 3000));--> statement-breakpoint
CREATE POLICY "Authenticated users can view project essays" ON "project_member_essays" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "Users can link own published essays" ON "project_member_essays" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((profile_id = current_profile_id() AND essay_id IN (SELECT e.id FROM essays e WHERE e.author_profile_id = current_profile_id() AND e.published_at IS NOT NULL)));--> statement-breakpoint
CREATE POLICY "Users can unlink own essays" ON "project_member_essays" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((profile_id = current_profile_id()));--> statement-breakpoint
CREATE POLICY "Owners, coaches and admins can view postmotorolas" ON "project_postmotorolas" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((profile_id = current_profile_id() OR is_coach_or_admin()));--> statement-breakpoint
CREATE POLICY "Users can create own postmotorolas" ON "project_postmotorolas" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((profile_id = current_profile_id()));--> statement-breakpoint
CREATE POLICY "Users can update own postmotorolas" ON "project_postmotorolas" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ((profile_id = current_profile_id())) WITH CHECK ((profile_id = current_profile_id()));--> statement-breakpoint
CREATE POLICY "Users can delete own postmotorolas" ON "project_postmotorolas" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((profile_id = current_profile_id()));