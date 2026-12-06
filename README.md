<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/brand/logo.png">
  <img src="public/brand/logo-ink.png" alt="CADEMY logo" width="140">
</picture>

# CADEMY for Onshape

**A step-by-step platform for learning mechanical CAD in Onshape by building real, fully dimensioned parts.**

150 projects · 5 levels · 102 skills · engineering drawings and 3D models for every part · a 3D workspace you navigate like CAD

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![three.js](https://img.shields.io/badge/three.js-R3F-000000?logo=threedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/deployed%20on-Vercel-000000?logo=vercel&logoColor=white)
![Tests](https://img.shields.io/badge/tests-223%20passing-2ea44f?logo=vitest&logoColor=white)

<img src="docs/images/home.png" alt="The CADEMY home screen: a 3D workspace where each section of the site is a part you click to fly into" width="900">

</div>

## Why

Most people learn CAD by watching tutorials and forgetting them. CADEMY is the opposite: a structured path where you build real parts from real engineering drawings, check your own work, and move up only when the skills are there.

CADEMY does not connect to Onshape and never sees inside anyone's documents. Learners report measurements from Onshape (volumes, lengths, counts) and the app checks them against the specification, saying honestly what a match does and does not prove.

## Features

| | |
| --- | --- |
| **150 projects in 5 levels** | From a keychain tag to engineering capstones, in teaching order: tutorial → guided → partial → independent → challenge → capstone. |
| **Real engineering drawings** | Every part with definite geometry has a dimensioned drawing (views, sections, third-angle projection) rendered from the project's own dimension table, so the print, the steps and the checks always agree. |
| **3D models of the parts** | 62 parts are modelled in the browser with constructive solid geometry, built from the same dimensions. Every model's volume is checked in automated tests against the volume the project expects. |
| **Learning engine** | Per-skill mastery from evidence and independence, four graded hints then the full solution, spaced review, a placement test that finds your level, and a next-project recommendation with its reason. |
| **A 3D workspace** | Home and the Learn pages are a CAD-style 3D scene with a view cube, orbit, pan and zoom. Click a part to fly into that section. Works on phones with touch controls. |
| **Admin area** | Analytics, an accounts list with CSV export, and editing of every level, module, project, lesson, quiz and placement question without redeploying. Edits survive re-seeding. |
| **Accounts** | Email sign-up, secure sessions, and password reset with a 6-digit emailed code (hashed, expiring, attempt-limited). |

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/images/learn.png" alt="Learn: the five levels float as platforms carrying parts from each level"><br><sub><b>Learn</b>: each level floats as a platform carrying its parts</sub></td>
    <td width="50%"><img src="docs/images/module.png" alt="A module's projects as 3D parts, light theme"><br><sub><b>A module</b>: every project shown as its 3D part (light theme)</sub></td>
  </tr>
  <tr>
    <td><img src="docs/images/drawing.png" alt="A project page with its dimensioned engineering drawing"><br><sub><b>Project</b>: the dimensioned drawing to model from</sub></td>
    <td><img src="docs/images/model.png" alt="The same project's 3D model, built from its dimensions"><br><sub><b>3D model</b>: generated in the browser from the drawing's dimensions</sub></td>
  </tr>
  <tr>
    <td><img src="docs/images/landing.png" alt="The landing page with the CADEMY jet in 3D"><br><sub><b>Landing page</b>: the logo's jet, modelled in CAD</sub></td>
    <td align="center"><img src="docs/images/phone.png" alt="The Learn page on a phone" width="240"><br><sub><b>On a phone</b>: the same 3D menus with touch controls</sub></td>
  </tr>
</table>

## How it's built

| Layer | Technology | Role |
| --- | --- | --- |
| Web app | **Next.js 16** (App Router), **React 19**, **TypeScript** | Pages and the app's own REST API (`/api/v1`) in one codebase |
| 3D | **three.js** with **React Three Fiber** and **three-bvh-csg** | Workspace scenes and part models built from dimensions; mesh building runs in Web Workers |
| Data | **PostgreSQL** on **Neon**, **Drizzle ORM** | Accounts, progress and the curriculum; SQL migrations; embedded PGlite for local development |
| Auth | **Better Auth** | Sign-up, sessions, hashed passwords, emailed reset codes |
| Email | **Nodemailer** (Gmail SMTP) or **Resend** | Password reset codes |
| Hosting | **Vercel** | Serverless hosting; every production deploy applies migrations and seeds the curriculum first |
| Testing | **Vitest**, **Playwright** | Unit and integration tests against real PostgreSQL, and browser tests |

```mermaid
flowchart LR
  B[Browser<br/>React + three.js] -->|pages| N[Next.js on Vercel]
  B -->|/api/v1| N
  N --> A[Better Auth]
  N --> S[Services and<br/>learning engines]
  S --> D[(PostgreSQL<br/>Neon)]
  A --> D
  A -->|reset codes| E[Email<br/>Gmail SMTP / Resend]
  C[Curriculum as code<br/>projects · drawings · models] -->|validated, then seeded| D
```

### Engineering highlights

- **One source of truth for every part.** Each project's dimension table drives its drawing, its 3D model, the numbers in its instructions and the measurements it checks. A validator fails the build if a drawing's geometry and its dimensions disagree.
- **Models that are verified, not just drawn.** CSG models are cleaned (welded, T-junctions split), checked for open edges, and compared by volume with each project's expected value in the test suite.
- **Smooth 3D on modest hardware.** Geometry is built off the main thread in a Web Worker pool, scenes render only while visible, and ready-made meshes are generated at build time.
- **Secure by default.** Same-origin checks on every write, per-user rate limits stored in PostgreSQL (so they hold across serverless instances), input validation with Zod, admin access enforced on the server, a strict Content Security Policy, and no IDs trusted from the client.
- **Tested like production.** Integration tests run against an in-memory PostgreSQL; the release was also checked end to end on phone, tablet, laptop and desktop, in dark and light themes, through the same database driver the live site uses.

## Run it locally

Requires Node.js 20.9 or newer. No database server is needed locally.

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
| `npm test` | Unit and integration tests (Vitest, in-memory PostgreSQL) |
| `npm run test:e2e` | Browser smoke tests (Playwright) |
| `npm run validate:curriculum` | Checks every project, drawing, skill, quiz and link |
| `npm run db:migrate` / `db:seed` / `db:setup` | Apply migrations / load curriculum content / both |
| `npm run db:generate` | Create a migration after editing `src/server/db/schema.ts` |

## Project layout

```
src/
  app/            Next.js App Router: (public), (auth), (app) pages and /api/v1 routes
  components/     UI, app shell, 3D workspace and stages, drawing renderer
  curriculum/     Curriculum as code: structure, skills, projects, quizzes, models, validator
  lib/            Shared helpers (units, evidence checks, 3D model building)
  server/         Database schema and client, auth, services, learning engines
drizzle/          SQL migrations
scripts/          Migrate, seed, validate, deploy and report scripts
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
- [Curriculum matrix](docs/CURRICULUM_MATRIX.md): every project and skill

## Configuration

All settings are environment variables; [`.env.example`](.env.example) documents each one. No secrets are committed.

| Variable | Needed for | Notes |
| --- | --- | --- |
| `DATABASE_URL` | always | `postgres://…?sslmode=require` in production; `pglite:.data/pglite` locally |
| `BETTER_AUTH_SECRET` | always | Random, at least 32 bytes; never reuse between environments |
| `BETTER_AUTH_URL` | always | The site's public URL |
| `ADMIN_EMAILS` | admin area | Comma-separated emails of administrators |
| `SMTP_USER`, `SMTP_PASS` | password reset (Gmail) | A Gmail address and a Google App password; or `RESEND_API_KEY` + `EMAIL_FROM` for Resend |
| `CONTACT_EMAIL`, `SITE_OWNER` | legal pages | Contact shown in the Privacy Policy and Terms |

## License

Copyright © 2026 Tanishk Naik. All rights reserved. The source is published for viewing; no licence is granted to copy, modify or redistribute it.

CADEMY is an independent project and is not affiliated with Onshape or PTC.
