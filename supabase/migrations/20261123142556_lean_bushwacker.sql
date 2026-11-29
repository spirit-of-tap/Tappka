CREATE TABLE "feedback_votes" (
	"github_issue_number" integer NOT NULL,
	"profile_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "feedback_votes_pkey" PRIMARY KEY("github_issue_number","profile_id"),
	CONSTRAINT "feedback_votes_issue_number_check" CHECK (github_issue_number > 0)
);
--> statement-breakpoint
ALTER TABLE "feedback_votes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "feedback_votes" ADD CONSTRAINT "feedback_votes_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "feedback_votes_profile_idx" ON "feedback_votes" USING btree ("profile_id" uuid_ops);--> statement-breakpoint
CREATE POLICY "Authenticated users can view feedback votes" ON "feedback_votes" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "Users can add their own feedback vote" ON "feedback_votes" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((profile_id = current_profile_id()));--> statement-breakpoint
CREATE POLICY "Users can remove their own feedback vote" ON "feedback_votes" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((profile_id = current_profile_id()));