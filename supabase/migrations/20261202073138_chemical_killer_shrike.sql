CREATE TYPE "public"."preparation_kind" AS ENUM('rich', 'interactive');--> statement-breakpoint
CREATE TABLE "training_session_preparation_state" (
	"training_session_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "training_session_preparation_state_pkey" PRIMARY KEY("training_session_id","profile_id"),
	CONSTRAINT "training_session_preparation_state_data_size_check" CHECK (pg_column_size(data) <= 131072)
);
--> statement-breakpoint
ALTER TABLE "training_session_preparation_state" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "training_session_preparations" ADD COLUMN "kind" "preparation_kind" DEFAULT 'rich' NOT NULL;--> statement-breakpoint
ALTER TABLE "training_session_preparations" ADD COLUMN "interactive_html" text;--> statement-breakpoint
ALTER TABLE "training_session_preparation_state" ADD CONSTRAINT "training_session_preparation_state_session_id_fkey" FOREIGN KEY ("training_session_id") REFERENCES "public"."training_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "training_session_preparation_state" ADD CONSTRAINT "training_session_preparation_state_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "training_session_preparations" ADD CONSTRAINT "training_session_preparations_interactive_html_check" CHECK (kind = 'rich' OR (interactive_html IS NOT NULL AND octet_length(interactive_html) BETWEEN 1 AND 512000));--> statement-breakpoint
CREATE POLICY "Own preparation state is readable" ON "training_session_preparation_state" AS PERMISSIVE FOR SELECT TO "authenticated" USING (profile_id = current_profile_id());--> statement-breakpoint
CREATE POLICY "Own preparation state can be created" ON "training_session_preparation_state" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (profile_id = current_profile_id() AND (training_session_id IN (SELECT training_session_id FROM training_session_preparations WHERE published_at IS NOT NULL) OR training_session_id IN (SELECT id FROM training_sessions WHERE team_id IN (SELECT team_id FROM profiles WHERE id = current_profile_id() AND access_removed_at IS NULL)) OR is_admin()));--> statement-breakpoint
CREATE POLICY "Own preparation state can be updated" ON "training_session_preparation_state" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (profile_id = current_profile_id()) WITH CHECK (profile_id = current_profile_id() AND (training_session_id IN (SELECT training_session_id FROM training_session_preparations WHERE published_at IS NOT NULL) OR training_session_id IN (SELECT id FROM training_sessions WHERE team_id IN (SELECT team_id FROM profiles WHERE id = current_profile_id() AND access_removed_at IS NULL)) OR is_admin()));--> statement-breakpoint
CREATE POLICY "Own preparation state can be deleted" ON "training_session_preparation_state" AS PERMISSIVE FOR DELETE TO "authenticated" USING (profile_id = current_profile_id());