# Architecture

## Stack

- **Next.js 16** (App Router, React 19, Server Components) with TypeScript
- **PostgreSQL** through **Drizzle ORM**; **PGlite** (PostgreSQL compiled to WebAssembly) for local development and tests
- **Better Auth** for email and password accounts, database sessions and rate limits
- **Zod** for every input that crosses a trust boundary
- CSS Modules and a small token-based design system (`src/app/globals.css`); no UI framework

## Layers

```
Browser ──> Server Components (pages) ──> services ──> Drizzle ──> PostgreSQL
   │                                        ▲    │
   └──> client components ──> /api/v1/* ────┘    └──> engines (pure functions)
```

- **Pages** in `src/app/(app)` are Server Components. They call services directly, so most screens render without client-side fetching.
- **Client components** handle interaction (ticking steps, entering measurements, quizzes) and call the JSON API in `src/app/api/v1` through `src/lib/api-client.ts`.
- **Services** (`src/server/services`) hold all database access. Every function that touches learner data takes the authenticated user's id and filters by it, so a record id from the client is never trusted on its own: another user's record behaves exactly like one that does not exist (404).
- **Engines** (`src/server/engine`) are pure functions with no database access: mastery and skill states, recommendations, placement scoring, progress rules and achievements. They are unit-tested in isolation.

## Request handling

API routes are declared with `route()` from `src/server/api/http.ts`, which applies, in order:

1. a same-origin check on writes (the `Origin` header must match the site or `BETTER_AUTH_URL`);
2. authentication (`required`, `optional` or `admin`);
3. an optional fixed-window rate limit stored in PostgreSQL, so it holds across serverless instances;
4. Zod validation of the JSON body and query string, with field-level error details;
5. a consistent envelope: `{ ok: true, data }` or `{ ok: false, error: { code, message, details? } }`.

Errors thrown as `ApiError` keep their status and code; database outages become `503 unavailable`; anything else becomes a generic `500` without internals.

`src/proxy.ts` sends signed-out visitors of the learner area to `/sign-in?next=…`. It only looks for a session cookie; the real session check happens again in the `(app)` layout, the page and every API route. The `next` target is restricted to same-site paths (`src/lib/safe-next.ts`).

## Authentication

Better Auth (`src/server/auth/auth.ts`) provides email and password sign-up with scrypt hashing, 30-day database sessions, rate limits on sign-in, sign-up and password reset, password reset by email (Resend) and account deletion. Cookies are `Secure` in production. Admins are the emails in `ADMIN_EMAILS`, or profiles with the `admin` role.

A session hook records every new session (each sign-in, including the automatic one after sign-up) as `signed_in` activity. The admin accounts page (`/admin/users`, API `GET /api/v1/admin/users`, `?format=csv` to download) lists each account with its join date, last sign-in and sign-in count. Sign-in events are kept out of the learner's own history but included in their data export, and the sign-up page tells people that administrators can see their email and sign-in dates.

## Content

The curriculum is TypeScript in `src/curriculum`: structure, skills with lessons, 150 projects, quizzes, the placement test and achievements. It is validated (`src/curriculum/validate.ts`) before every build and seed, then upserted into the database by `src/server/db/seed.ts`. The app reads content from the database, not from the source files, so admins can edit it at runtime. Rows edited in the admin area are marked and are not overwritten by later seeds unless `--force` is used.

A small in-process cache (`getContentIndex()` in `services/content.ts`) keeps the project and skill metadata the engines need; it expires after a minute and admin edits clear it.

See [CURRICULUM.md](CURRICULUM.md) for how content is authored.

## Learning model

- **Evidence**: completing a project adds evidence to each skill it exercises, weighted by the skill's role (introduces, practises, applies), the project's difficulty, how independently it was done (hints, solution, confidence) and whether it is a repeat. Quizzes and placement add small amounts.
- **Skill states**: locked → learning → practicing → competent → advanced → mastered. The higher states also require independent completions at a minimum difficulty, so repeated tutorials never reach "advanced".
- **Reviews**: each practice schedules the next review; strong performances push it further out.
- **Recommendations**: the curriculum order is the backbone; candidates near the front are re-scored for weak skills, due reviews, session length and difficulty jumps, and the chosen project comes with a reason.
- **Verification**: learners report measurements; `src/lib/evidence.ts` checks them against the spec (tolerances, ranges, unit slips) in the browser for instant feedback and again on the server before completion.

## Visual design

The interface is drawn like an engineering drawing sheet, in the logo's colours:

- **Tokens** in `src/app/globals.css`: the logo's navy (`#0d1925`) as paper, near-white text and hairlines (`--line`, `--line-2`, `--line-3`), white for interactive elements, amber (`--hi`) only for "current" or "next" markers, pale blue (`--dim`) for dimensions, green and red for status. Corners are square (`--radius: 2px`).
- **Sheet frame** (`src/components/shell/SheetFrame.tsx`): a fixed margin around every page with a trim line, the drawing border and ISO-style zone markers (1–8 across, A–F down). `--frame` sets its width and shrinks on small screens; sticky elements offset by it.
- **Corner ticks**: add the global `ticks` class to a framed element to draw registration marks at its corners; they lengthen on hover.
- **Logo**: `brand/logo-source.png` is the original. `npx tsx scripts/brand-assets.ts` regenerates the transparent site logo (`public/brand/logo.png`), the favicon (`src/app/icon.png`) and the touch icon (`src/app/apple-icon.png`) from it.

## Drawings

Project drawings use a compact DSL (`DrawingItem` in `src/curriculum/types.ts`) rendered to SVG by `src/components/drawing/DrawingSheet.tsx`. Dimension labels refer to the project's dimension table, and the validator checks that every dimension annotation measures the value it claims.

## Security notes

- Security headers (nosniff, frame denial, referrer and permissions policies) are set in `next.config.ts`.
- Uploaded screenshots are checked by content (PNG, JPEG or WebP magic bytes), capped in size and count, stored in PostgreSQL and served only to their owner.
- Onshape links are validated against the document URL format; the app never calls the Onshape API.
- Secrets live only in environment variables; `.env.local` and databases are git-ignored.
