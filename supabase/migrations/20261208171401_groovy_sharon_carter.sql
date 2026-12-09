CREATE TABLE "project_member_reflections" (
	"project_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"self_evaluation" text,
	"peer_feedback" text,
	"atp" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_member_reflections_pkey" PRIMARY KEY("project_id","profile_id"),
	CONSTRAINT "project_member_reflections_self_evaluation_check" CHECK ("project_member_reflections"."self_evaluation" IS NULL OR char_length("project_member_reflections"."self_evaluation") <= 5000),
	CONSTRAINT "project_member_reflections_peer_feedback_check" CHECK ("project_member_reflections"."peer_feedback" IS NULL OR char_length("project_member_reflections"."peer_feedback") <= 5000),
	CONSTRAINT "project_member_reflections_atp_check" CHECK ("project_member_reflections"."atp" IS NULL OR char_length("project_member_reflections"."atp") <= 5000)
);
--> statement-breakpoint
ALTER TABLE "project_member_reflections" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "project_member_shares" (
	"project_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"share_percent" numeric(5, 2),
	"share_czk" bigint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_member_shares_pkey" PRIMARY KEY("project_id","profile_id"),
	CONSTRAINT "project_member_shares_percent_check" CHECK ("project_member_shares"."share_percent" IS NULL OR ("project_member_shares"."share_percent" >= 0 AND "project_member_shares"."share_percent" <= 100)),
	CONSTRAINT "project_member_shares_czk_check" CHECK ("project_member_shares"."share_czk" IS NULL OR "project_member_shares"."share_czk" >= 0)
);
--> statement-breakpoint
ALTER TABLE "project_member_shares" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "project_members" (
	"project_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"role" text,
	"role_description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_members_pkey" PRIMARY KEY("project_id","profile_id"),
	CONSTRAINT "project_members_role_check" CHECK ("project_members"."role" IS NULL OR char_length("project_members"."role") <= 80),
	CONSTRAINT "project_members_role_description_check" CHECK ("project_members"."role_description" IS NULL OR char_length("project_members"."role_description") <= 2000)
);
--> statement-breakpoint
ALTER TABLE "project_members" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"logo" text,
	"website_url" text,
	"instagram_url" text,
	"facebook_url" text,
	"linkedin_url" text,
	"tiktok_url" text,
	"started_on" date,
	"ended_on" date,
	"accounting_team_id" uuid NOT NULL,
	"revenue_czk" bigint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by_profile_id" uuid,
	"updated_by_profile_id" uuid,
	CONSTRAINT "projects_name_check" CHECK (char_length(btrim("projects"."name")) BETWEEN 1 AND 60),
	CONSTRAINT "projects_description_check" CHECK ("projects"."description" IS NULL OR char_length("projects"."description") <= 2000),
	CONSTRAINT "projects_dates_check" CHECK ("projects"."ended_on" IS NULL OR "projects"."started_on" IS NULL OR "projects"."ended_on" >= "projects"."started_on"),
	CONSTRAINT "projects_revenue_check" CHECK ("projects"."revenue_czk" IS NULL OR "projects"."revenue_czk" >= 0)
);
--> statement-breakpoint
ALTER TABLE "projects" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "time_tags" ADD COLUMN "project_id" uuid;--> statement-breakpoint
ALTER TABLE "project_member_reflections" ADD CONSTRAINT "project_member_reflections_member_fkey" FOREIGN KEY ("project_id","profile_id") REFERENCES "public"."project_members"("project_id","profile_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_member_shares" ADD CONSTRAINT "project_member_shares_member_fkey" FOREIGN KEY ("project_id","profile_id") REFERENCES "public"."project_members"("project_id","profile_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_members" ADD CONSTRAINT "project_members_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_members" ADD CONSTRAINT "project_members_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_accounting_team_id_fkey" FOREIGN KEY ("accounting_team_id") REFERENCES "public"."teams"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_created_by_profile_id_fkey" FOREIGN KEY ("created_by_profile_id") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_updated_by_profile_id_fkey" FOREIGN KEY ("updated_by_profile_id") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "project_members_profile_idx" ON "project_members" USING btree ("profile_id" uuid_ops);--> statement-breakpoint
CREATE UNIQUE INDEX "projects_name_key" ON "projects" USING btree (lower(btrim("name")));--> statement-breakpoint
CREATE INDEX "projects_accounting_team_idx" ON "projects" USING btree ("accounting_team_id" uuid_ops);--> statement-breakpoint
ALTER TABLE "time_tags" ADD CONSTRAINT "time_tags_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "time_tags_project_id_key" ON "time_tags" USING btree ("project_id" uuid_ops) WHERE (project_id IS NOT NULL);--> statement-breakpoint
CREATE POLICY "Owners, coaches and admins can view reflections" ON "project_member_reflections" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((profile_id = current_profile_id() OR is_coach_or_admin()));--> statement-breakpoint
CREATE POLICY "Users can create own reflection" ON "project_member_reflections" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((profile_id = current_profile_id()));--> statement-breakpoint
CREATE POLICY "Users can update own reflection" ON "project_member_reflections" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ((profile_id = current_profile_id())) WITH CHECK ((profile_id = current_profile_id()));--> statement-breakpoint
CREATE POLICY "Users can delete own reflection" ON "project_member_reflections" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((profile_id = current_profile_id() OR is_coach_or_admin()));--> statement-breakpoint
CREATE POLICY "Project members, coaches and admins can view shares" ON "project_member_shares" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((profile_id = current_profile_id() OR is_coach_or_admin() OR project_id IN (SELECT pm.project_id FROM project_members pm WHERE pm.profile_id = current_profile_id())));--> statement-breakpoint
CREATE POLICY "Users can create own share" ON "project_member_shares" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((profile_id = current_profile_id() OR is_coach_or_admin()));--> statement-breakpoint
CREATE POLICY "Users can update own share" ON "project_member_shares" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ((profile_id = current_profile_id() OR is_coach_or_admin())) WITH CHECK ((profile_id = current_profile_id() OR is_coach_or_admin()));--> statement-breakpoint
CREATE POLICY "Users can delete own share" ON "project_member_shares" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((profile_id = current_profile_id() OR is_coach_or_admin()));--> statement-breakpoint
CREATE POLICY "Authenticated users can view project members" ON "project_members" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "Users can join projects" ON "project_members" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((profile_id = current_profile_id() OR is_coach_or_admin()));--> statement-breakpoint
CREATE POLICY "Users can update own project membership" ON "project_members" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ((profile_id = current_profile_id() OR is_coach_or_admin())) WITH CHECK ((profile_id = current_profile_id() OR is_coach_or_admin()));--> statement-breakpoint
CREATE POLICY "Users can leave projects" ON "project_members" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((profile_id = current_profile_id() OR is_coach_or_admin()));--> statement-breakpoint
CREATE POLICY "Authenticated users can view projects" ON "projects" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "Users can create projects" ON "projects" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((created_by_profile_id = current_profile_id()));--> statement-breakpoint
CREATE POLICY "Members, coaches and admins can update projects" ON "projects" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ((is_coach_or_admin() OR id IN (SELECT pm.project_id FROM project_members pm WHERE pm.profile_id = current_profile_id()))) WITH CHECK ((is_coach_or_admin() OR id IN (SELECT pm.project_id FROM project_members pm WHERE pm.profile_id = current_profile_id())));--> statement-breakpoint
CREATE POLICY "Coaches and admins can delete projects" ON "projects" AS PERMISSIVE FOR DELETE TO "authenticated" USING (is_coach_or_admin());