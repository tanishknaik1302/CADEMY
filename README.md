# CADEMY for Onshape

A structured, progress-tracked curriculum for learning mechanical CAD in [Onshape](https://www.onshape.com/). Learners work through 150 dimensioned projects, from a first sketch to a released, fully documented motorized camera slider. The app tracks what they have practised, how independently, and what to do next.

CADEMY does not connect to Onshape and cannot see inside anyone's documents. Learners report measurements from Onshape (volumes, lengths, counts, links), and the app checks those numbers against the specification. A matching volume confirms the overall sizes; it does not prove every feature is in the right place, and the app says so.

## What is in it

- **Curriculum**: 5 levels, 24 modules and 150 projects (tutorial → guided → partial → independent → challenge → capstone), 102 skills with short lessons, 12 quizzes and a 25-question placement test. Every project has a dimension table, 4 graded hints, a solution and checks on the learner's reported measurements; parts with definite geometry also have a dimensioned schematic drawing.
- **Learning engine**: mastery states per skill based on evidence and independence, spaced review, weak-skill plans, a recommendation with a plain-language reason, and achievements.
- **Learner tools**: notes, bookmarks, history, a private portfolio with screenshots, metric or imperial units.
- **Admin area**: an accounts list (every account, when it joined and last signed in, with a CSV download), and editing of projects, lessons, skills and questions without redeploying. Admin edits survive re-seeding.

## Requirements

- Node.js 20.9 or newer
- For production: a PostgreSQL database (for example Neon or Supabase). Local development needs no database server; it uses embedded [PGlite](https://pglite.dev/).

## Run it locally

```bash
npm install
cp .env.example .env.local        # Windows: copy .env.example .env.local
```

Set `BETTER_AUTH_SECRET` in `.env.local` to a random value:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Then create and fill the local database, and start the app:

```bash
npm run db:setup
npm run dev
```

Open <http://localhost:3000> and create an account. To see the admin area, put your email in `ADMIN_EMAILS`.

PGlite allows one process at a time: stop `npm run dev` before running `db:migrate` or `db:seed`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Makes any missing ready-made 3D meshes, then starts the development server |
| `npm run build` | Validates the curriculum, makes the ready-made 3D meshes, then builds for production |
| `npm start` | Serves the production build |
| `npm run check` | Typecheck, lint, drawing audit, tests and build |
| `npm run meshes` | Builds every course part and the jet ahead of time into `public/models/` (not committed), so browsers download them instead of building them |
| `npm test` | Unit and integration tests (Vitest, in-memory PostgreSQL) |
| `npm run test:e2e` | Browser smoke tests (Playwright, uses Microsoft Edge by default) |
| `npm run validate:curriculum` | Checks every project, drawing, skill, quiz and link |
| `npm run curriculum:matrix` | Regenerates `docs/CURRICULUM_MATRIX.md` |
| `npm run db:migrate` / `db:seed` / `db:setup` | Apply migrations / load curriculum content / both |
| `npm run db:generate` | Create a migration after editing `src/server/db/schema.ts` |

## Project layout

```
src/
  app/            Next.js App Router: (public), (auth), (app) pages and /api/v1 routes
  components/     UI, app shell, drawing renderer, learning components
  curriculum/     Curriculum as code: structure, skills, projects, quizzes, validator
  lib/            Shared browser/server helpers (units, evidence checks, Onshape links)
  server/         Database schema and client, auth, services, pure learning engines
  proxy.ts        Sends signed-out visitors to sign-in and back
drizzle/          SQL migrations
scripts/          Migrate, seed, validate and report scripts
tests/            Integration tests and test helpers
e2e/              Playwright smoke tests
docs/             Architecture, deployment, database, testing and curriculum guides
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md): how requests, services, engines and content fit together
- [Deployment](docs/DEPLOYMENT.md): Vercel with Neon or Supabase, and self-hosting
- [Database](docs/DATABASE.md): drivers, migrations, seeding and tables
- [Testing](docs/TESTING.md): unit, integration and end-to-end tests
- [Curriculum authoring](docs/CURRICULUM.md): how projects are written and validated
- [Curriculum matrix](docs/CURRICULUM_MATRIX.md): every project and skill, generated

## Configuration

All settings are environment variables; `.env.example` documents each one. Only `.env.example` is committed.

| Variable | Needed for | Notes |
| --- | --- | --- |
| `DATABASE_URL` | always | `postgres://…?sslmode=require` in production; `pglite:.data/pglite` locally |
| `BETTER_AUTH_SECRET` | always | Random, at least 32 bytes; never reuse between environments |
| `BETTER_AUTH_URL` | always | The site's public URL, e.g. `https://academy.example.com` |
| `ADMIN_EMAILS` | admin area | Comma-separated; these accounts see the admin area, including the accounts list |
| `SMTP_USER`, `SMTP_PASS` | password reset in production (Gmail) | A Gmail address and a Google App password; or set `RESEND_API_KEY` + `EMAIL_FROM` for Resend. With neither, the reset link is hidden in production |

## License

Private project. All rights reserved.
