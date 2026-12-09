CREATE TABLE "project_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"storage_key" text NOT NULL,
	"width" integer,
	"height" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by_profile_id" uuid,
	CONSTRAINT "project_images_storage_key_check" CHECK ("project_images"."storage_key" LIKE ('project-image/' || "project_images"."project_id"::text || '/%')),
	CONSTRAINT "project_images_size_check" CHECK (("project_images"."width" IS NULL OR "project_images"."width" > 0) AND ("project_images"."height" IS NULL OR "project_images"."height" > 0))
);
--> statement-breakpoint
ALTER TABLE "project_images" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "project_images" ADD CONSTRAINT "project_images_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_images" ADD CONSTRAINT "project_images_created_by_profile_id_fkey" FOREIGN KEY ("created_by_profile_id") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "project_images_project_idx" ON "project_images" USING btree ("project_id" uuid_ops,"created_at" timestamptz_ops);--> statement-breakpoint
CREATE POLICY "Authenticated users can view project images" ON "project_images" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "Members, coaches and admins can add project images" ON "project_images" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((created_by_profile_id = current_profile_id() AND (is_coach_or_admin() OR project_id IN (SELECT pm.project_id FROM project_members pm WHERE pm.profile_id = current_profile_id()))));--> statement-breakpoint
CREATE POLICY "Members, coaches and admins can delete project images" ON "project_images" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((is_coach_or_admin() OR project_id IN (SELECT pm.project_id FROM project_members pm WHERE pm.profile_id = current_profile_id())));