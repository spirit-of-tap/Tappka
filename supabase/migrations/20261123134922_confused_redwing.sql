ALTER TABLE "feedback" ADD COLUMN "github_issue_number" integer;--> statement-breakpoint
ALTER TABLE "feedback" ADD COLUMN "github_issue_url" text;--> statement-breakpoint
CREATE UNIQUE INDEX "feedback_github_issue_number_idx" ON "feedback" USING btree ("github_issue_number" int4_ops) WHERE "feedback"."github_issue_number" IS NOT NULL;