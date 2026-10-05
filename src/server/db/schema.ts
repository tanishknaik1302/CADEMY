/**
 * Database schema (PostgreSQL, via Drizzle ORM).
 *
 * Conventions
 * - Curriculum content tables use the content slug as the primary key. Slugs are
 *   stable identifiers shared by the TypeScript curriculum source, the seed script,
 *   URLs and user progress rows, so re-seeding never orphans progress.
 * - User-owned tables cascade on user deletion (account deletion removes everything).
 * - User rows reference content with the default ON DELETE NO ACTION: content is
 *   unpublished, never hard-deleted, so learning history is preserved.
 */
import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  customType,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });
const created = () => ts('created_at').defaultNow().notNull();
const updated = () =>
  ts('updated_at')
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date());

const bytea = customType<{ data: Buffer; driverData: Buffer | Uint8Array }>({
  dataType() {
    return 'bytea';
  },
  fromDriver(value) {
    return Buffer.from(value);
  },
});

/* ───────────────────────────── enums ───────────────────────────── */

export const userRole = pgEnum('user_role', ['learner', 'admin']);
export const unitSystem = pgEnum('unit_system', ['metric', 'imperial']);
export const projectType = pgEnum('project_type', [
  'part',
  'assembly',
  'sheet_metal',
  'surface',
  'drawing',
  'debugging',
  'design_intent',
  'capstone',
]);
export const independenceLevel = pgEnum('independence_level', [
  'tutorial',
  'guided',
  'partial',
  'independent',
  'challenge',
  'capstone',
]);
export const skillRole = pgEnum('skill_role', ['introduces', 'practices', 'applies']);
export const hintKind = pgEnum('hint_kind', ['conceptual', 'strategy', 'feature', 'specific']);
export const progressStatus = pgEnum('progress_status', ['not_started', 'in_progress', 'completed']);
export const lessonStatus = pgEnum('lesson_status', ['started', 'completed']);
export const attemptOutcome = pgEnum('attempt_outcome', ['in_progress', 'completed', 'abandoned']);
export const targetType = pgEnum('target_type', ['project', 'lesson', 'skill']);
export const skillState = pgEnum('skill_state', ['locked', 'learning', 'practicing', 'competent', 'advanced', 'mastered']);
export const assessmentKind = pgEnum('assessment_kind', ['placement', 'checkpoint']);
export const recommendationKind = pgEnum('recommendation_kind', ['next', 'review', 'challenge', 'daily']);
export const personalStatus = pgEnum('personal_status', ['planned', 'active', 'done', 'archived']);
export const portfolioSection = pgEnum('portfolio_section', [
  'foundations',
  'intermediate',
  'advanced',
  'engineering',
  'capstone',
  'personal',
]);

/* ─────────────────── authentication (Better Auth) ─────────────────── */

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').default(false).notNull(),
  image: text('image'),
  createdAt: created(),
  updatedAt: updated(),
});

export const session = pgTable(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: ts('expires_at').notNull(),
    token: text('token').notNull().unique(),
    createdAt: created(),
    updatedAt: updated(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  (t) => [index('session_user_idx').on(t.userId)],
);

export const account = pgTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: ts('access_token_expires_at'),
    refreshTokenExpiresAt: ts('refresh_token_expires_at'),
    scope: text('scope'),
    password: text('password'),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [index('account_user_idx').on(t.userId)],
);

export const verification = pgTable(
  'verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: ts('expires_at').notNull(),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [index('verification_identifier_idx').on(t.identifier)],
);

export const rateLimit = pgTable('rate_limit', {
  id: text('id').primaryKey(),
  key: text('key').notNull().unique(),
  count: integer('count').notNull(),
  lastRequest: bigint('last_request', { mode: 'number' }).notNull(),
});

/* ───────────────────────────── profile ───────────────────────────── */

export const media = pgTable(
  'media',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    mimeType: text('mime_type').notNull(),
    byteSize: integer('byte_size').notNull(),
    data: bytea('data').notNull(),
    createdAt: created(),
  },
  (t) => [index('media_user_idx').on(t.userId), check('media_size_limit', sql`${t.byteSize} <= 2097152`)],
);

export const profile = pgTable('profile', {
  userId: text('user_id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  displayName: text('display_name').notNull(),
  role: userRole('role').default('learner').notNull(),
  avatarMediaId: uuid('avatar_media_id').references(() => media.id, { onDelete: 'set null' }),
  units: unitSystem('units').default('metric').notNull(),
  sessionMinutes: integer('session_minutes').default(45).notNull(),
  dailyPractice: boolean('daily_practice').default(true).notNull(),
  remindUnfinished: boolean('remind_unfinished').default(true).notNull(),
  remindReview: boolean('remind_review').default(true).notNull(),
  placementLevel: integer('placement_level'),
  placementCompletedAt: ts('placement_completed_at'),
  onboardedAt: ts('onboarded_at'),
  /** When the tutorial was offered on Home, after setup. It is offered once per account. */
  tutorialOfferedAt: ts('tutorial_offered_at'),
  createdAt: created(),
  updatedAt: updated(),
});

/* ───────────────────────────── curriculum ───────────────────────────── */

export const skillCategory = pgTable('skill_category', {
  slug: text('slug').primaryKey(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  sortOrder: integer('sort_order').notNull(),
});

export type LessonContent = {
  explanation: string;
  why: string;
  whenToUse: string;
  whenNotToUse: string;
  commonMistakes: string[];
  miniExercise: string;
  guidedExample: string[];
  advancedApplication: string;
  onshapeLocation: string;
};

export const skill = pgTable(
  'skill',
  {
    slug: text('slug').primaryKey(),
    categorySlug: text('category_slug')
      .notNull()
      .references(() => skillCategory.slug),
    name: text('name').notNull(),
    summary: text('summary').notNull(),
    /** 1 (foundational) – 5 (expert). Used to weight mastery. */
    tier: integer('tier').notNull(),
    sortOrder: integer('sort_order').notNull(),
    published: boolean('published').default(true).notNull(),
    adminEditedAt: ts('admin_edited_at'),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [index('skill_category_idx').on(t.categorySlug), check('skill_tier_range', sql`${t.tier} between 1 and 5`)],
);

/** A course is one of the five levels. */
export const course = pgTable('course', {
  slug: text('slug').primaryKey(),
  level: integer('level').notNull().unique(),
  title: text('title').notNull(),
  subtitle: text('subtitle').notNull(),
  description: text('description').notNull(),
  published: boolean('published').default(true).notNull(),
  adminEditedAt: ts('admin_edited_at'),
  createdAt: created(),
  updatedAt: updated(),
});

export const courseModule = pgTable(
  'module',
  {
    slug: text('slug').primaryKey(),
    courseSlug: text('course_slug')
      .notNull()
      .references(() => course.slug),
    code: text('code').notNull().unique(),
    title: text('title').notNull(),
    summary: text('summary').notNull(),
    sortOrder: integer('sort_order').notNull(),
    published: boolean('published').default(true).notNull(),
    adminEditedAt: ts('admin_edited_at'),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [index('module_course_idx').on(t.courseSlug)],
);

export const lesson = pgTable(
  'lesson',
  {
    slug: text('slug').primaryKey(),
    moduleSlug: text('module_slug')
      .notNull()
      .references(() => courseModule.slug),
    skillSlug: text('skill_slug')
      .notNull()
      .references(() => skill.slug),
    title: text('title').notNull(),
    summary: text('summary').notNull(),
    content: jsonb('content').$type<LessonContent>().notNull(),
    estimatedMinutes: integer('estimated_minutes').notNull(),
    sortOrder: integer('sort_order').notNull(),
    published: boolean('published').default(true).notNull(),
    adminEditedAt: ts('admin_edited_at'),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [index('lesson_module_idx').on(t.moduleSlug), index('lesson_skill_idx').on(t.skillSlug)],
);

/* Structured JSON payloads stored on a project. Their shapes are defined in
   src/curriculum/types.ts and validated by src/curriculum/validate.ts. */
export type {
  ChecklistItemSpec,
  DimensionSpec,
  DrawingSpec,
  EvidenceSpec,
  MistakeSpec,
  StepSpec,
} from '../../curriculum/types';
import type {
  ChecklistItemSpec,
  DimensionSpec,
  DrawingSpec,
  EvidenceSpec,
  MistakeSpec,
  StepSpec,
} from '../../curriculum/types';

export const project = pgTable(
  'project',
  {
    slug: text('slug').primaryKey(),
    number: integer('number').notNull().unique(),
    code: text('code').notNull().unique(),
    moduleSlug: text('module_slug')
      .notNull()
      .references(() => courseModule.slug),
    title: text('title').notNull(),
    summary: text('summary').notNull(),
    brief: text('brief').notNull(),
    level: integer('level').notNull(),
    difficulty: integer('difficulty').notNull(),
    estimatedMinutes: integer('estimated_minutes').notNull(),
    projectType: projectType('project_type').notNull(),
    independence: independenceLevel('independence').notNull(),
    partsCount: integer('parts_count').default(1).notNull(),
    learningObjectives: jsonb('learning_objectives').$type<string[]>().notNull(),
    engineeringObjectives: jsonb('engineering_objectives').$type<string[]>().notNull(),
    onshapeConcepts: jsonb('onshape_concepts').$type<string[]>().notNull(),
    requirements: jsonb('requirements').$type<string[]>().notNull(),
    dimensions: jsonb('dimensions').$type<DimensionSpec[]>().notNull(),
    constraints: jsonb('constraints').$type<string[]>().notNull(),
    steps: jsonb('steps').$type<StepSpec[]>().notNull(),
    commonMistakes: jsonb('common_mistakes').$type<MistakeSpec[]>().notNull(),
    validationChecklist: jsonb('validation_checklist').$type<ChecklistItemSpec[]>().notNull(),
    evidence: jsonb('evidence').$type<EvidenceSpec[]>().notNull(),
    extensionChallenges: jsonb('extension_challenges').$type<string[]>().notNull(),
    solutionExplanation: text('solution_explanation').notNull(),
    drawing: jsonb('drawing').$type<DrawingSpec | null>(),
    revision: integer('revision').default(1).notNull(),
    published: boolean('published').default(true).notNull(),
    adminEditedAt: ts('admin_edited_at'),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [
    index('project_module_idx').on(t.moduleSlug),
    index('project_level_idx').on(t.level, t.number),
    check('project_difficulty_range', sql`${t.difficulty} between 1 and 10`),
    check('project_level_range', sql`${t.level} between 1 and 5`),
  ],
);

export const projectSkill = pgTable(
  'project_skill',
  {
    projectSlug: text('project_slug')
      .notNull()
      .references(() => project.slug, { onDelete: 'cascade' }),
    skillSlug: text('skill_slug')
      .notNull()
      .references(() => skill.slug),
    role: skillRole('role').notNull(),
  },
  (t) => [primaryKey({ columns: [t.projectSlug, t.skillSlug] }), index('project_skill_skill_idx').on(t.skillSlug)],
);

export const projectPrerequisite = pgTable(
  'project_prerequisite',
  {
    projectSlug: text('project_slug')
      .notNull()
      .references(() => project.slug, { onDelete: 'cascade' }),
    prerequisiteSlug: text('prerequisite_slug')
      .notNull()
      .references(() => project.slug, { onDelete: 'cascade' }),
  },
  (t) => [
    primaryKey({ columns: [t.projectSlug, t.prerequisiteSlug] }),
    index('project_prereq_reverse_idx').on(t.prerequisiteSlug),
    check('project_prereq_not_self', sql`${t.projectSlug} <> ${t.prerequisiteSlug}`),
  ],
);

/** "Recommended next" links between projects (curriculum authoring, not per-user). */
export const projectLink = pgTable(
  'project_link',
  {
    projectSlug: text('project_slug')
      .notNull()
      .references(() => project.slug, { onDelete: 'cascade' }),
    relatedSlug: text('related_slug')
      .notNull()
      .references(() => project.slug, { onDelete: 'cascade' }),
    sortOrder: integer('sort_order').default(0).notNull(),
  },
  (t) => [primaryKey({ columns: [t.projectSlug, t.relatedSlug] })],
);

export const hint = pgTable(
  'hint',
  {
    projectSlug: text('project_slug')
      .notNull()
      .references(() => project.slug, { onDelete: 'cascade' }),
    level: integer('level').notNull(),
    kind: hintKind('kind').notNull(),
    body: text('body').notNull(),
  },
  (t) => [primaryKey({ columns: [t.projectSlug, t.level] }), check('hint_level_range', sql`${t.level} between 1 and 4`)],
);

export const quiz = pgTable('quiz', {
  slug: text('slug').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  level: integer('level').notNull(),
  sortOrder: integer('sort_order').notNull(),
  published: boolean('published').default(true).notNull(),
  adminEditedAt: ts('admin_edited_at'),
  createdAt: created(),
  updatedAt: updated(),
});

export const quizQuestion = pgTable(
  'quiz_question',
  {
    id: text('id').primaryKey(),
    quizSlug: text('quiz_slug')
      .notNull()
      .references(() => quiz.slug, { onDelete: 'cascade' }),
    skillSlug: text('skill_slug')
      .notNull()
      .references(() => skill.slug),
    prompt: text('prompt').notNull(),
    choices: jsonb('choices').$type<string[]>().notNull(),
    answerIndex: integer('answer_index').notNull(),
    explanation: text('explanation').notNull(),
    difficulty: integer('difficulty').notNull(),
    sortOrder: integer('sort_order').notNull(),
    adminEditedAt: ts('admin_edited_at'),
  },
  (t) => [index('quiz_question_quiz_idx').on(t.quizSlug)],
);

export const assessment = pgTable('assessment', {
  slug: text('slug').primaryKey(),
  kind: assessmentKind('kind').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  level: integer('level'),
  published: boolean('published').default(true).notNull(),
  createdAt: created(),
  updatedAt: updated(),
});

export const assessmentQuestion = pgTable(
  'assessment_question',
  {
    id: text('id').primaryKey(),
    assessmentSlug: text('assessment_slug')
      .notNull()
      .references(() => assessment.slug, { onDelete: 'cascade' }),
    skillSlug: text('skill_slug')
      .notNull()
      .references(() => skill.slug),
    level: integer('level').notNull(),
    prompt: text('prompt').notNull(),
    choices: jsonb('choices').$type<string[]>().notNull(),
    answerIndex: integer('answer_index').notNull(),
    explanation: text('explanation').notNull(),
    sortOrder: integer('sort_order').notNull(),
    adminEditedAt: ts('admin_edited_at'),
  },
  (t) => [index('assessment_question_assessment_idx').on(t.assessmentSlug)],
);

export const achievement = pgTable('achievement', {
  slug: text('slug').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  sortOrder: integer('sort_order').notNull(),
  adminEditedAt: ts('admin_edited_at'),
});

/* ───────────────────────────── user progress ───────────────────────────── */

export const userLessonProgress = pgTable(
  'user_lesson_progress',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    lessonSlug: text('lesson_slug')
      .notNull()
      .references(() => lesson.slug),
    status: lessonStatus('status').notNull(),
    startedAt: created(),
    completedAt: ts('completed_at'),
    updatedAt: updated(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.lessonSlug] })],
);

export const projectAttempt = pgTable(
  'project_attempt',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    projectSlug: text('project_slug')
      .notNull()
      .references(() => project.slug),
    outcome: attemptOutcome('outcome').default('in_progress').notNull(),
    hintsUsed: integer('hints_used').default(0).notNull(),
    solutionViewed: boolean('solution_viewed').default(false).notNull(),
    startedAt: created(),
    endedAt: ts('ended_at'),
  },
  (t) => [index('attempt_user_project_idx').on(t.userId, t.projectSlug)],
);

export const userProjectProgress = pgTable(
  'user_project_progress',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    projectSlug: text('project_slug')
      .notNull()
      .references(() => project.slug),
    status: progressStatus('status').default('not_started').notNull(),
    currentAttemptId: uuid('current_attempt_id').references(() => projectAttempt.id, { onDelete: 'set null' }),
    stepsDone: jsonb('steps_done').$type<number[]>().default([]).notNull(),
    checklistDone: jsonb('checklist_done').$type<string[]>().default([]).notNull(),
    evidence: jsonb('evidence').$type<Record<string, string>>().default({}).notNull(),
    onshapeUrl: text('onshape_url'),
    startedAt: ts('started_at'),
    lastActivityAt: ts('last_activity_at').defaultNow().notNull(),
    completedAt: ts('completed_at'),
    timesCompleted: integer('times_completed').default(0).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.projectSlug] }),
    index('upp_user_status_idx').on(t.userId, t.status),
    index('upp_user_activity_idx').on(t.userId, t.lastActivityAt),
  ],
);

export const projectCompletion = pgTable(
  'project_completion',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    projectSlug: text('project_slug')
      .notNull()
      .references(() => project.slug),
    attemptId: uuid('attempt_id')
      .notNull()
      .references(() => projectAttempt.id, { onDelete: 'cascade' }),
    hintsUsed: integer('hints_used').notNull(),
    solutionViewed: boolean('solution_viewed').notNull(),
    independent: boolean('independent').notNull(),
    confidence: integer('confidence').notNull(),
    /** 0–1 performance factor used by the mastery engine. */
    performance: real('performance').notNull(),
    evidence: jsonb('evidence').$type<Record<string, string>>().default({}).notNull(),
    onshapeUrl: text('onshape_url'),
    completedAt: created(),
  },
  (t) => [
    uniqueIndex('completion_attempt_unique').on(t.attemptId),
    index('completion_user_idx').on(t.userId, t.completedAt),
    check('completion_confidence_range', sql`${t.confidence} between 1 and 5`),
  ],
);

export const userHint = pgTable(
  'user_hint',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    projectSlug: text('project_slug')
      .notNull()
      .references(() => project.slug),
    attemptId: uuid('attempt_id')
      .notNull()
      .references(() => projectAttempt.id, { onDelete: 'cascade' }),
    /** 1–4 for hints, 5 for the full solution. */
    level: integer('level').notNull(),
    revealedAt: created(),
  },
  (t) => [uniqueIndex('user_hint_attempt_level_unique').on(t.attemptId, t.level), index('user_hint_user_idx').on(t.userId)],
);

export const userSkill = pgTable(
  'user_skill',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    skillSlug: text('skill_slug')
      .notNull()
      .references(() => skill.slug),
    state: skillState('state').default('locked').notNull(),
    evidence: real('evidence').default(0).notNull(),
    practiceCount: integer('practice_count').default(0).notNull(),
    independentCount: integer('independent_count').default(0).notNull(),
    bestDifficulty: integer('best_difficulty').default(0).notNull(),
    struggle: real('struggle').default(0).notNull(),
    lastPerformance: real('last_performance'),
    intervalDays: real('interval_days').default(0).notNull(),
    lastPracticedAt: ts('last_practiced_at'),
    nextReviewAt: ts('next_review_at'),
    updatedAt: updated(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.skillSlug] }), index('user_skill_review_idx').on(t.userId, t.nextReviewAt)],
);

export const quizAttempt = pgTable(
  'quiz_attempt',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    quizSlug: text('quiz_slug')
      .notNull()
      .references(() => quiz.slug),
    answers: jsonb('answers').$type<Record<string, number>>().notNull(),
    score: integer('score').notNull(),
    total: integer('total').notNull(),
    completedAt: created(),
  },
  (t) => [index('quiz_attempt_user_idx').on(t.userId, t.quizSlug)],
);

export type PlacementResult = {
  level: number;
  strongSkills: string[];
  weakSkills: string[];
  missingPrerequisites: string[];
  recommendedProject: string | null;
  recommendedPath: string[];
  byLevel: { level: number; correct: number; total: number }[];
};

export const assessmentAttempt = pgTable(
  'assessment_attempt',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    assessmentSlug: text('assessment_slug')
      .notNull()
      .references(() => assessment.slug),
    answers: jsonb('answers').$type<Record<string, number>>().notNull(),
    score: integer('score').notNull(),
    total: integer('total').notNull(),
    result: jsonb('result').$type<PlacementResult>().notNull(),
    completedAt: created(),
  },
  (t) => [index('assessment_attempt_user_idx').on(t.userId, t.assessmentSlug)],
);

export const userAchievement = pgTable(
  'user_achievement',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    achievementSlug: text('achievement_slug')
      .notNull()
      .references(() => achievement.slug),
    earnedAt: created(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.achievementSlug] })],
);

export const note = pgTable(
  'note',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    targetType: targetType('target_type').notNull(),
    targetSlug: text('target_slug').notNull(),
    body: text('body').notNull(),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [
    uniqueIndex('note_user_target_unique').on(t.userId, t.targetType, t.targetSlug),
    index('note_user_updated_idx').on(t.userId, t.updatedAt),
  ],
);

/** Bookmarks for projects ("saved projects"), lessons and skills. */
export const bookmark = pgTable(
  'bookmark',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    targetType: targetType('target_type').notNull(),
    targetSlug: text('target_slug').notNull(),
    createdAt: created(),
  },
  (t) => [uniqueIndex('bookmark_user_target_unique').on(t.userId, t.targetType, t.targetSlug)],
);

export const personalProject = pgTable(
  'personal_project',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    description: text('description').default('').notNull(),
    onshapeUrl: text('onshape_url'),
    notes: text('notes').default('').notNull(),
    status: personalStatus('status').default('active').notNull(),
    section: portfolioSection('section').default('personal').notNull(),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [index('personal_project_user_idx').on(t.userId, t.updatedAt)],
);

export const personalProjectSkill = pgTable(
  'personal_project_skill',
  {
    personalProjectId: uuid('personal_project_id')
      .notNull()
      .references(() => personalProject.id, { onDelete: 'cascade' }),
    skillSlug: text('skill_slug')
      .notNull()
      .references(() => skill.slug),
  },
  (t) => [primaryKey({ columns: [t.personalProjectId, t.skillSlug] })],
);

export const personalProjectImage = pgTable(
  'personal_project_image',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    personalProjectId: uuid('personal_project_id')
      .notNull()
      .references(() => personalProject.id, { onDelete: 'cascade' }),
    mediaId: uuid('media_id')
      .notNull()
      .references(() => media.id, { onDelete: 'cascade' }),
    caption: text('caption').default('').notNull(),
    createdAt: created(),
  },
  (t) => [index('ppi_project_idx').on(t.personalProjectId)],
);

export const curriculumRecommendation = pgTable(
  'curriculum_recommendation',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    kind: recommendationKind('kind').notNull(),
    projectSlug: text('project_slug').references(() => project.slug),
    skillSlug: text('skill_slug').references(() => skill.slug),
    reason: text('reason').notNull(),
    factors: jsonb('factors').$type<Record<string, number>>().default({}).notNull(),
    /** Calendar day (YYYY-MM-DD, UTC) the recommendation belongs to. */
    day: text('day').notNull(),
    createdAt: created(),
  },
  (t) => [index('recommendation_user_idx').on(t.userId, t.createdAt), index('recommendation_user_day_idx').on(t.userId, t.kind, t.day)],
);

export const activity = pgTable(
  'activity',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    targetType: text('target_type'),
    targetSlug: text('target_slug'),
    meta: jsonb('meta').$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: created(),
  },
  (t) => [index('activity_user_created_idx').on(t.userId, t.createdAt)],
);

/** Problems learners report (wrong values, broken pages, typos). Read by administrators. */
export const problemReport = pgTable(
  'problem_report',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    page: text('page'),
    message: text('message').notNull(),
    status: text('status').$type<'open' | 'resolved'>().default('open').notNull(),
    createdAt: created(),
    resolvedAt: ts('resolved_at'),
  },
  (t) => [index('problem_report_status_created_idx').on(t.status, t.createdAt)],
);

export const apiRateLimit = pgTable('api_rate_limit', {
  key: text('key').primaryKey(),
  count: integer('count').notNull(),
  windowStart: ts('window_start').notNull(),
});
