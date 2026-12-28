CREATE TYPE "public"."cross_kind" AS ENUM('training_session', 'business_meeting', 'project_meeting', 'tap_spirit', 'other');--> statement-breakpoint
CREATE TABLE "crossfertilizations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profile_id" uuid NOT NULL,
	"training_session_id" uuid,
	"kind" "cross_kind" DEFAULT 'training_session' NOT NULL,
	"host_team" text,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"coach" text,
	"topic" text,
	"goal" text,
	"takeaway" text,
	"learning_contract_link" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "crossfertilizations_manual_has_date" CHECK (training_session_id IS NOT NULL OR starts_at IS NOT NULL),
	CONSTRAINT "crossfertilizations_ends_after_start" CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at >= starts_at)
);
--> statement-breakpoint
ALTER TABLE "crossfertilizations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "crossfertilizations" ADD CONSTRAINT "crossfertilizations_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crossfertilizations" ADD CONSTRAINT "crossfertilizations_training_session_id_fkey" FOREIGN KEY ("training_session_id") REFERENCES "public"."training_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crossfertilizations" ADD CONSTRAINT "crossfertilizations_guest_fkey" FOREIGN KEY ("training_session_id","profile_id") REFERENCES "public"."training_session_guests"("training_session_id","profile_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "crossfertilizations_profile_idx" ON "crossfertilizations" USING btree ("profile_id" uuid_ops);--> statement-breakpoint
CREATE UNIQUE INDEX "crossfertilizations_profile_session_key" ON "crossfertilizations" USING btree ("profile_id" uuid_ops,"training_session_id" uuid_ops);--> statement-breakpoint
CREATE POLICY "Users can view their own crossfertilizations" ON "crossfertilizations" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((profile_id = current_profile_id()));--> statement-breakpoint
CREATE POLICY "Users can create their own crossfertilizations" ON "crossfertilizations" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((profile_id = current_profile_id()));--> statement-breakpoint
CREATE POLICY "Users can update their own crossfertilizations" ON "crossfertilizations" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ((profile_id = current_profile_id())) WITH CHECK ((profile_id = current_profile_id()));--> statement-breakpoint
CREATE POLICY "Users can delete their own crossfertilizations" ON "crossfertilizations" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((profile_id = current_profile_id()));