ALTER TABLE "profile" DROP COLUMN "experience_level";--> statement-breakpoint
ALTER TABLE "profile" DROP COLUMN "cad_experience";--> statement-breakpoint
ALTER TABLE "profile" DROP COLUMN "onshape_experience";--> statement-breakpoint
ALTER TABLE "profile" DROP COLUMN "interests";--> statement-breakpoint
ALTER TABLE "profile" DROP COLUMN "goals";--> statement-breakpoint
ALTER TABLE "profile" DROP COLUMN "weekly_target_minutes";--> statement-breakpoint
DROP TYPE "public"."experience_level";--> statement-breakpoint
UPDATE "session" SET "ip_address" = NULL, "user_agent" = NULL;
