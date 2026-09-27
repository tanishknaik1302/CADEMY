CREATE TYPE "public"."assessment_kind" AS ENUM('placement', 'checkpoint');--> statement-breakpoint
CREATE TYPE "public"."attempt_outcome" AS ENUM('in_progress', 'completed', 'abandoned');--> statement-breakpoint
CREATE TYPE "public"."experience_level" AS ENUM('none', 'some', 'regular', 'professional');--> statement-breakpoint
CREATE TYPE "public"."hint_kind" AS ENUM('conceptual', 'strategy', 'feature', 'specific');--> statement-breakpoint
CREATE TYPE "public"."independence_level" AS ENUM('tutorial', 'guided', 'partial', 'independent', 'challenge', 'capstone');--> statement-breakpoint
CREATE TYPE "public"."lesson_status" AS ENUM('started', 'completed');--> statement-breakpoint
CREATE TYPE "public"."personal_status" AS ENUM('planned', 'active', 'done', 'archived');--> statement-breakpoint
CREATE TYPE "public"."portfolio_section" AS ENUM('foundations', 'intermediate', 'advanced', 'engineering', 'capstone', 'personal');--> statement-breakpoint
CREATE TYPE "public"."progress_status" AS ENUM('not_started', 'in_progress', 'completed');--> statement-breakpoint
CREATE TYPE "public"."project_type" AS ENUM('part', 'assembly', 'sheet_metal', 'surface', 'drawing', 'debugging', 'design_intent', 'capstone');--> statement-breakpoint
CREATE TYPE "public"."recommendation_kind" AS ENUM('next', 'review', 'challenge', 'daily');--> statement-breakpoint
CREATE TYPE "public"."skill_role" AS ENUM('introduces', 'practices', 'applies');--> statement-breakpoint
CREATE TYPE "public"."skill_state" AS ENUM('locked', 'learning', 'practicing', 'competent', 'advanced', 'mastered');--> statement-breakpoint
CREATE TYPE "public"."target_type" AS ENUM('project', 'lesson', 'skill');--> statement-breakpoint
CREATE TYPE "public"."unit_system" AS ENUM('metric', 'imperial');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('learner', 'admin');--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "achievement" (
	"slug" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"sort_order" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "activity" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"type" text NOT NULL,
	"target_type" text,
	"target_slug" text,
	"meta" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "api_rate_limit" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer NOT NULL,
	"window_start" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "assessment" (
	"slug" text PRIMARY KEY NOT NULL,
	"kind" "assessment_kind" NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"level" integer,
	"published" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "assessment_attempt" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"assessment_slug" text NOT NULL,
	"answers" jsonb NOT NULL,
	"score" integer NOT NULL,
	"total" integer NOT NULL,
	"result" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "assessment_question" (
	"id" text PRIMARY KEY NOT NULL,
	"assessment_slug" text NOT NULL,
	"skill_slug" text NOT NULL,
	"level" integer NOT NULL,
	"prompt" text NOT NULL,
	"choices" jsonb NOT NULL,
	"answer_index" integer NOT NULL,
	"explanation" text NOT NULL,
	"sort_order" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bookmark" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"target_type" "target_type" NOT NULL,
	"target_slug" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "course" (
	"slug" text PRIMARY KEY NOT NULL,
	"level" integer NOT NULL,
	"title" text NOT NULL,
	"subtitle" text NOT NULL,
	"description" text NOT NULL,
	"published" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "course_level_unique" UNIQUE("level")
);
--> statement-breakpoint
CREATE TABLE "module" (
	"slug" text PRIMARY KEY NOT NULL,
	"course_slug" text NOT NULL,
	"code" text NOT NULL,
	"title" text NOT NULL,
	"summary" text NOT NULL,
	"sort_order" integer NOT NULL,
	"published" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "module_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "curriculum_recommendation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"kind" "recommendation_kind" NOT NULL,
	"project_slug" text,
	"skill_slug" text,
	"reason" text NOT NULL,
	"factors" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"day" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hint" (
	"project_slug" text NOT NULL,
	"level" integer NOT NULL,
	"kind" "hint_kind" NOT NULL,
	"body" text NOT NULL,
	CONSTRAINT "hint_project_slug_level_pk" PRIMARY KEY("project_slug","level"),
	CONSTRAINT "hint_level_range" CHECK ("hint"."level" between 1 and 4)
);
--> statement-breakpoint
CREATE TABLE "lesson" (
	"slug" text PRIMARY KEY NOT NULL,
	"module_slug" text NOT NULL,
	"skill_slug" text NOT NULL,
	"title" text NOT NULL,
	"summary" text NOT NULL,
	"content" jsonb NOT NULL,
	"estimated_minutes" integer NOT NULL,
	"sort_order" integer NOT NULL,
	"published" boolean DEFAULT true NOT NULL,
	"admin_edited_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"mime_type" text NOT NULL,
	"byte_size" integer NOT NULL,
	"data" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "media_size_limit" CHECK ("media"."byte_size" <= 2097152)
);
--> statement-breakpoint
CREATE TABLE "note" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"target_type" "target_type" NOT NULL,
	"target_slug" text NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "personal_project" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"onshape_url" text,
	"notes" text DEFAULT '' NOT NULL,
	"status" "personal_status" DEFAULT 'active' NOT NULL,
	"section" "portfolio_section" DEFAULT 'personal' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "personal_project_image" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"personal_project_id" uuid NOT NULL,
	"media_id" uuid NOT NULL,
	"caption" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "personal_project_skill" (
	"personal_project_id" uuid NOT NULL,
	"skill_slug" text NOT NULL,
	CONSTRAINT "personal_project_skill_personal_project_id_skill_slug_pk" PRIMARY KEY("personal_project_id","skill_slug")
);
--> statement-breakpoint
CREATE TABLE "profile" (
	"user_id" text PRIMARY KEY NOT NULL,
	"display_name" text NOT NULL,
	"role" "user_role" DEFAULT 'learner' NOT NULL,
	"experience_level" "experience_level" DEFAULT 'none' NOT NULL,
	"cad_experience" "experience_level" DEFAULT 'none' NOT NULL,
	"onshape_experience" "experience_level" DEFAULT 'none' NOT NULL,
	"interests" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"goals" text DEFAULT '' NOT NULL,
	"avatar_media_id" uuid,
	"units" "unit_system" DEFAULT 'metric' NOT NULL,
	"weekly_target_minutes" integer DEFAULT 180 NOT NULL,
	"session_minutes" integer DEFAULT 45 NOT NULL,
	"daily_practice" boolean DEFAULT true NOT NULL,
	"remind_unfinished" boolean DEFAULT true NOT NULL,
	"remind_review" boolean DEFAULT true NOT NULL,
	"placement_level" integer,
	"placement_completed_at" timestamp with time zone,
	"onboarded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "project" (
	"slug" text PRIMARY KEY NOT NULL,
	"number" integer NOT NULL,
	"code" text NOT NULL,
	"module_slug" text NOT NULL,
	"title" text NOT NULL,
	"summary" text NOT NULL,
	"brief" text NOT NULL,
	"level" integer NOT NULL,
	"difficulty" integer NOT NULL,
	"estimated_minutes" integer NOT NULL,
	"project_type" "project_type" NOT NULL,
	"independence" "independence_level" NOT NULL,
	"parts_count" integer DEFAULT 1 NOT NULL,
	"learning_objectives" jsonb NOT NULL,
	"engineering_objectives" jsonb NOT NULL,
	"onshape_concepts" jsonb NOT NULL,
	"requirements" jsonb NOT NULL,
	"dimensions" jsonb NOT NULL,
	"constraints" jsonb NOT NULL,
	"steps" jsonb NOT NULL,
	"common_mistakes" jsonb NOT NULL,
	"validation_checklist" jsonb NOT NULL,
	"evidence" jsonb NOT NULL,
	"extension_challenges" jsonb NOT NULL,
	"solution_explanation" text NOT NULL,
	"drawing" jsonb,
	"revision" integer DEFAULT 1 NOT NULL,
	"published" boolean DEFAULT true NOT NULL,
	"admin_edited_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_number_unique" UNIQUE("number"),
	CONSTRAINT "project_code_unique" UNIQUE("code"),
	CONSTRAINT "project_difficulty_range" CHECK ("project"."difficulty" between 1 and 10),
	CONSTRAINT "project_level_range" CHECK ("project"."level" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "project_attempt" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"project_slug" text NOT NULL,
	"outcome" "attempt_outcome" DEFAULT 'in_progress' NOT NULL,
	"hints_used" integer DEFAULT 0 NOT NULL,
	"solution_viewed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "project_completion" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"project_slug" text NOT NULL,
	"attempt_id" uuid NOT NULL,
	"hints_used" integer NOT NULL,
	"solution_viewed" boolean NOT NULL,
	"independent" boolean NOT NULL,
	"confidence" integer NOT NULL,
	"performance" real NOT NULL,
	"evidence" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"onshape_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "completion_confidence_range" CHECK ("project_completion"."confidence" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "project_link" (
	"project_slug" text NOT NULL,
	"related_slug" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "project_link_project_slug_related_slug_pk" PRIMARY KEY("project_slug","related_slug")
);
--> statement-breakpoint
CREATE TABLE "project_prerequisite" (
	"project_slug" text NOT NULL,
	"prerequisite_slug" text NOT NULL,
	CONSTRAINT "project_prerequisite_project_slug_prerequisite_slug_pk" PRIMARY KEY("project_slug","prerequisite_slug"),
	CONSTRAINT "project_prereq_not_self" CHECK ("project_prerequisite"."project_slug" <> "project_prerequisite"."prerequisite_slug")
);
--> statement-breakpoint
CREATE TABLE "project_skill" (
	"project_slug" text NOT NULL,
	"skill_slug" text NOT NULL,
	"role" "skill_role" NOT NULL,
	CONSTRAINT "project_skill_project_slug_skill_slug_pk" PRIMARY KEY("project_slug","skill_slug")
);
--> statement-breakpoint
CREATE TABLE "quiz" (
	"slug" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"level" integer NOT NULL,
	"sort_order" integer NOT NULL,
	"published" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quiz_attempt" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"quiz_slug" text NOT NULL,
	"answers" jsonb NOT NULL,
	"score" integer NOT NULL,
	"total" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quiz_question" (
	"id" text PRIMARY KEY NOT NULL,
	"quiz_slug" text NOT NULL,
	"skill_slug" text NOT NULL,
	"prompt" text NOT NULL,
	"choices" jsonb NOT NULL,
	"answer_index" integer NOT NULL,
	"explanation" text NOT NULL,
	"difficulty" integer NOT NULL,
	"sort_order" integer NOT NULL,
	"admin_edited_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "rate_limit" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"count" integer NOT NULL,
	"last_request" bigint NOT NULL,
	CONSTRAINT "rate_limit_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "skill" (
	"slug" text PRIMARY KEY NOT NULL,
	"category_slug" text NOT NULL,
	"name" text NOT NULL,
	"summary" text NOT NULL,
	"tier" integer NOT NULL,
	"sort_order" integer NOT NULL,
	"published" boolean DEFAULT true NOT NULL,
	"admin_edited_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "skill_tier_range" CHECK ("skill"."tier" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "skill_category" (
	"slug" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"sort_order" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "user_achievement" (
	"user_id" text NOT NULL,
	"achievement_slug" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_achievement_user_id_achievement_slug_pk" PRIMARY KEY("user_id","achievement_slug")
);
--> statement-breakpoint
CREATE TABLE "user_hint" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"project_slug" text NOT NULL,
	"attempt_id" uuid NOT NULL,
	"level" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_lesson_progress" (
	"user_id" text NOT NULL,
	"lesson_slug" text NOT NULL,
	"status" "lesson_status" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_lesson_progress_user_id_lesson_slug_pk" PRIMARY KEY("user_id","lesson_slug")
);
--> statement-breakpoint
CREATE TABLE "user_project_progress" (
	"user_id" text NOT NULL,
	"project_slug" text NOT NULL,
	"status" "progress_status" DEFAULT 'not_started' NOT NULL,
	"current_attempt_id" uuid,
	"steps_done" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"checklist_done" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"evidence" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"onshape_url" text,
	"started_at" timestamp with time zone,
	"last_activity_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	"times_completed" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "user_project_progress_user_id_project_slug_pk" PRIMARY KEY("user_id","project_slug")
);
--> statement-breakpoint
CREATE TABLE "user_skill" (
	"user_id" text NOT NULL,
	"skill_slug" text NOT NULL,
	"state" "skill_state" DEFAULT 'locked' NOT NULL,
	"evidence" real DEFAULT 0 NOT NULL,
	"practice_count" integer DEFAULT 0 NOT NULL,
	"independent_count" integer DEFAULT 0 NOT NULL,
	"best_difficulty" integer DEFAULT 0 NOT NULL,
	"struggle" real DEFAULT 0 NOT NULL,
	"last_performance" real,
	"interval_days" real DEFAULT 0 NOT NULL,
	"last_practiced_at" timestamp with time zone,
	"next_review_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_skill_user_id_skill_slug_pk" PRIMARY KEY("user_id","skill_slug")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity" ADD CONSTRAINT "activity_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_attempt" ADD CONSTRAINT "assessment_attempt_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_attempt" ADD CONSTRAINT "assessment_attempt_assessment_slug_assessment_slug_fk" FOREIGN KEY ("assessment_slug") REFERENCES "public"."assessment"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_question" ADD CONSTRAINT "assessment_question_assessment_slug_assessment_slug_fk" FOREIGN KEY ("assessment_slug") REFERENCES "public"."assessment"("slug") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_question" ADD CONSTRAINT "assessment_question_skill_slug_skill_slug_fk" FOREIGN KEY ("skill_slug") REFERENCES "public"."skill"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookmark" ADD CONSTRAINT "bookmark_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "module" ADD CONSTRAINT "module_course_slug_course_slug_fk" FOREIGN KEY ("course_slug") REFERENCES "public"."course"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "curriculum_recommendation" ADD CONSTRAINT "curriculum_recommendation_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "curriculum_recommendation" ADD CONSTRAINT "curriculum_recommendation_project_slug_project_slug_fk" FOREIGN KEY ("project_slug") REFERENCES "public"."project"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "curriculum_recommendation" ADD CONSTRAINT "curriculum_recommendation_skill_slug_skill_slug_fk" FOREIGN KEY ("skill_slug") REFERENCES "public"."skill"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hint" ADD CONSTRAINT "hint_project_slug_project_slug_fk" FOREIGN KEY ("project_slug") REFERENCES "public"."project"("slug") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson" ADD CONSTRAINT "lesson_module_slug_module_slug_fk" FOREIGN KEY ("module_slug") REFERENCES "public"."module"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson" ADD CONSTRAINT "lesson_skill_slug_skill_slug_fk" FOREIGN KEY ("skill_slug") REFERENCES "public"."skill"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media" ADD CONSTRAINT "media_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note" ADD CONSTRAINT "note_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personal_project" ADD CONSTRAINT "personal_project_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personal_project_image" ADD CONSTRAINT "personal_project_image_personal_project_id_personal_project_id_fk" FOREIGN KEY ("personal_project_id") REFERENCES "public"."personal_project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personal_project_image" ADD CONSTRAINT "personal_project_image_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personal_project_skill" ADD CONSTRAINT "personal_project_skill_personal_project_id_personal_project_id_fk" FOREIGN KEY ("personal_project_id") REFERENCES "public"."personal_project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personal_project_skill" ADD CONSTRAINT "personal_project_skill_skill_slug_skill_slug_fk" FOREIGN KEY ("skill_slug") REFERENCES "public"."skill"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile" ADD CONSTRAINT "profile_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile" ADD CONSTRAINT "profile_avatar_media_id_media_id_fk" FOREIGN KEY ("avatar_media_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project" ADD CONSTRAINT "project_module_slug_module_slug_fk" FOREIGN KEY ("module_slug") REFERENCES "public"."module"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_attempt" ADD CONSTRAINT "project_attempt_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_attempt" ADD CONSTRAINT "project_attempt_project_slug_project_slug_fk" FOREIGN KEY ("project_slug") REFERENCES "public"."project"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_completion" ADD CONSTRAINT "project_completion_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_completion" ADD CONSTRAINT "project_completion_project_slug_project_slug_fk" FOREIGN KEY ("project_slug") REFERENCES "public"."project"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_completion" ADD CONSTRAINT "project_completion_attempt_id_project_attempt_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."project_attempt"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_link" ADD CONSTRAINT "project_link_project_slug_project_slug_fk" FOREIGN KEY ("project_slug") REFERENCES "public"."project"("slug") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_link" ADD CONSTRAINT "project_link_related_slug_project_slug_fk" FOREIGN KEY ("related_slug") REFERENCES "public"."project"("slug") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_prerequisite" ADD CONSTRAINT "project_prerequisite_project_slug_project_slug_fk" FOREIGN KEY ("project_slug") REFERENCES "public"."project"("slug") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_prerequisite" ADD CONSTRAINT "project_prerequisite_prerequisite_slug_project_slug_fk" FOREIGN KEY ("prerequisite_slug") REFERENCES "public"."project"("slug") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_skill" ADD CONSTRAINT "project_skill_project_slug_project_slug_fk" FOREIGN KEY ("project_slug") REFERENCES "public"."project"("slug") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_skill" ADD CONSTRAINT "project_skill_skill_slug_skill_slug_fk" FOREIGN KEY ("skill_slug") REFERENCES "public"."skill"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_attempt" ADD CONSTRAINT "quiz_attempt_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_attempt" ADD CONSTRAINT "quiz_attempt_quiz_slug_quiz_slug_fk" FOREIGN KEY ("quiz_slug") REFERENCES "public"."quiz"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_question" ADD CONSTRAINT "quiz_question_quiz_slug_quiz_slug_fk" FOREIGN KEY ("quiz_slug") REFERENCES "public"."quiz"("slug") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_question" ADD CONSTRAINT "quiz_question_skill_slug_skill_slug_fk" FOREIGN KEY ("skill_slug") REFERENCES "public"."skill"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "skill" ADD CONSTRAINT "skill_category_slug_skill_category_slug_fk" FOREIGN KEY ("category_slug") REFERENCES "public"."skill_category"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_achievement" ADD CONSTRAINT "user_achievement_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_achievement" ADD CONSTRAINT "user_achievement_achievement_slug_achievement_slug_fk" FOREIGN KEY ("achievement_slug") REFERENCES "public"."achievement"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_hint" ADD CONSTRAINT "user_hint_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_hint" ADD CONSTRAINT "user_hint_project_slug_project_slug_fk" FOREIGN KEY ("project_slug") REFERENCES "public"."project"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_hint" ADD CONSTRAINT "user_hint_attempt_id_project_attempt_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."project_attempt"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_lesson_progress" ADD CONSTRAINT "user_lesson_progress_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_lesson_progress" ADD CONSTRAINT "user_lesson_progress_lesson_slug_lesson_slug_fk" FOREIGN KEY ("lesson_slug") REFERENCES "public"."lesson"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_project_progress" ADD CONSTRAINT "user_project_progress_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_project_progress" ADD CONSTRAINT "user_project_progress_project_slug_project_slug_fk" FOREIGN KEY ("project_slug") REFERENCES "public"."project"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_project_progress" ADD CONSTRAINT "user_project_progress_current_attempt_id_project_attempt_id_fk" FOREIGN KEY ("current_attempt_id") REFERENCES "public"."project_attempt"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_skill" ADD CONSTRAINT "user_skill_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_skill" ADD CONSTRAINT "user_skill_skill_slug_skill_slug_fk" FOREIGN KEY ("skill_slug") REFERENCES "public"."skill"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_user_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "activity_user_created_idx" ON "activity" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "assessment_attempt_user_idx" ON "assessment_attempt" USING btree ("user_id","assessment_slug");--> statement-breakpoint
CREATE INDEX "assessment_question_assessment_idx" ON "assessment_question" USING btree ("assessment_slug");--> statement-breakpoint
CREATE UNIQUE INDEX "bookmark_user_target_unique" ON "bookmark" USING btree ("user_id","target_type","target_slug");--> statement-breakpoint
CREATE INDEX "module_course_idx" ON "module" USING btree ("course_slug");--> statement-breakpoint
CREATE INDEX "recommendation_user_idx" ON "curriculum_recommendation" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "recommendation_user_day_idx" ON "curriculum_recommendation" USING btree ("user_id","kind","day");--> statement-breakpoint
CREATE INDEX "lesson_module_idx" ON "lesson" USING btree ("module_slug");--> statement-breakpoint
CREATE INDEX "lesson_skill_idx" ON "lesson" USING btree ("skill_slug");--> statement-breakpoint
CREATE INDEX "media_user_idx" ON "media" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "note_user_target_unique" ON "note" USING btree ("user_id","target_type","target_slug");--> statement-breakpoint
CREATE INDEX "note_user_updated_idx" ON "note" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "personal_project_user_idx" ON "personal_project" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "ppi_project_idx" ON "personal_project_image" USING btree ("personal_project_id");--> statement-breakpoint
CREATE INDEX "project_module_idx" ON "project" USING btree ("module_slug");--> statement-breakpoint
CREATE INDEX "project_level_idx" ON "project" USING btree ("level","number");--> statement-breakpoint
CREATE INDEX "attempt_user_project_idx" ON "project_attempt" USING btree ("user_id","project_slug");--> statement-breakpoint
CREATE UNIQUE INDEX "completion_attempt_unique" ON "project_completion" USING btree ("attempt_id");--> statement-breakpoint
CREATE INDEX "completion_user_idx" ON "project_completion" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "project_prereq_reverse_idx" ON "project_prerequisite" USING btree ("prerequisite_slug");--> statement-breakpoint
CREATE INDEX "project_skill_skill_idx" ON "project_skill" USING btree ("skill_slug");--> statement-breakpoint
CREATE INDEX "quiz_attempt_user_idx" ON "quiz_attempt" USING btree ("user_id","quiz_slug");--> statement-breakpoint
CREATE INDEX "quiz_question_quiz_idx" ON "quiz_question" USING btree ("quiz_slug");--> statement-breakpoint
CREATE INDEX "session_user_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "skill_category_idx" ON "skill" USING btree ("category_slug");--> statement-breakpoint
CREATE UNIQUE INDEX "user_hint_attempt_level_unique" ON "user_hint" USING btree ("attempt_id","level");--> statement-breakpoint
CREATE INDEX "user_hint_user_idx" ON "user_hint" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "upp_user_status_idx" ON "user_project_progress" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "upp_user_activity_idx" ON "user_project_progress" USING btree ("user_id","last_activity_at");--> statement-breakpoint
CREATE INDEX "user_skill_review_idx" ON "user_skill" USING btree ("user_id","next_review_at");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");