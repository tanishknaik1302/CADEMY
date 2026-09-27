# Database

## Drivers

`src/server/db/client.ts` picks the driver from `DATABASE_URL`:

| `DATABASE_URL` | Driver | Used for |
| --- | --- | --- |
| `postgres://…` or `postgresql://…` | postgres.js | Production and any real PostgreSQL |
| `pglite:<folder>` | PGlite, persisted to the folder | Local development (default `pglite:.data/pglite`) |
| `pglite:memory` | PGlite in memory | Integration tests |

The connection opens lazily on first use, so builds never touch a database. In production the app refuses to start without `DATABASE_URL`.

For serverless hosting, point `DATABASE_URL` at the provider's pooled endpoint; each instance holds one connection (`DATABASE_POOL_MAX`) and prepared statements are off unless `DATABASE_PREPARE=true`.

**PGlite is single-process.** While `npm run dev` is running it holds `.data/pglite`, so stop it before `db:migrate` or `db:seed`. To start over locally, stop the server, delete `.data/pglite` and run `npm run db:setup`.

## Migrations

The schema is defined in `src/server/db/schema.ts`. Migrations are SQL files in `drizzle/`, generated and committed:

```bash
npm run db:generate   # after editing schema.ts; writes drizzle/NNNN_*.sql
npm run db:migrate    # applies pending migrations to DATABASE_URL
```

The same migration files run against PGlite and PostgreSQL.

## Seeding

`npm run db:seed` loads `src/curriculum` into the database (`src/server/db/seed.ts`):

- It refuses to run if the curriculum has validation errors.
- Every row is upserted by slug or id, so seeding is repeatable.
- Content edited in the admin area is marked (`admin_edited_at`) and kept; `npm run db:seed -- --force` overwrites it.
- Content removed from the source is unpublished, never deleted, so learner history stays intact.

## Tables

**Authentication** (Better Auth): `user`, `session`, `account`, `verification`, `rate_limit`.

**Curriculum content**: `course`, `module`, `skill_category`, `skill`, `lesson`, `project`, `project_skill`, `project_prerequisite`, `project_link`, `hint`, `quiz`, `quiz_question`, `assessment`, `assessment_question`, `achievement`.

**Learner data**: `profile`, `project_attempt`, `user_project_progress`, `project_completion`, `user_hint`, `user_skill`, `user_lesson_progress`, `quiz_attempt`, `assessment_attempt`, `user_achievement`, `curriculum_recommendation`, `activity`, `note`, `bookmark`, `personal_project`, `personal_project_skill`, `personal_project_image`, `media`.

**Infrastructure**: `api_rate_limit` (fixed-window counters for API rate limits).

All learner data hangs off `user` through `ON DELETE CASCADE` foreign keys (directly, or through its parent row such as a personal project), so deleting an account removes that person's data.

## Data export

Signed-in users can download everything stored about them from Settings (`GET /api/v1/me/export`).
