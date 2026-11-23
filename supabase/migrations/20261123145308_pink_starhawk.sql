DROP POLICY "Authenticated users can view feedback votes" ON "feedback_votes" CASCADE;--> statement-breakpoint
DROP POLICY "Users can add their own feedback vote" ON "feedback_votes" CASCADE;--> statement-breakpoint
DROP POLICY "Users can remove their own feedback vote" ON "feedback_votes" CASCADE;--> statement-breakpoint
DROP TABLE "feedback_votes" CASCADE;