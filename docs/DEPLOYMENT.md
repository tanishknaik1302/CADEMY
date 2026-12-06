# Deployment

The app is a standard Next.js server application backed by PostgreSQL. The simplest setup is **Vercel** for the app and **Neon** or **Supabase** for the database. Any Node.js host with a PostgreSQL database works too.

PGlite (the local development database) is not for production: it is a single-process database stored in a local folder, and serverless platforms have neither.

## What you need

| Item | Where it comes from |
| --- | --- |
| A GitHub repository with this code | Your GitHub account |
| A Vercel account, connected to GitHub | <https://vercel.com> |
| A PostgreSQL database | Neon (<https://neon.tech>) or Supabase (<https://supabase.com>) |
| `BETTER_AUTH_SECRET` | Generate it yourself (below). Use a different value per environment. |
| Optional: a Resend API key and a verified sender | <https://resend.com>, only needed for password-reset emails |

Generate a secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

## 1. Create the database

**Neon**: create a project and copy two connection strings from the dashboard:

- the **pooled** string (its host contains `-pooler`) for the app, and
- the **direct** string for running migrations.

**Supabase**: create a project, then under *Connect* copy:

- the **Transaction pooler** string (port 6543) for the app, and
- the **Direct connection** or **Session pooler** string for running migrations.

Both must end with `?sslmode=require` (add it if missing). The app disables prepared statements by default, which transaction poolers require.

## 2. Create the tables and load the curriculum

Run this once from your computer against the **direct** connection string. It applies the migrations in `drizzle/` and seeds the curriculum.

macOS / Linux:

```bash
DATABASE_URL="postgres://…direct…?sslmode=require" npm run db:setup
```

Windows PowerShell:

```powershell
$env:DATABASE_URL="postgres://…direct…?sslmode=require"; npm run db:setup; Remove-Item Env:DATABASE_URL
```

Re-run `npm run db:setup` whenever you pull new migrations or curriculum changes. Seeding is idempotent and keeps edits made in the admin area.

Production deployments on Vercel also apply new migrations themselves before building (the `vercel-build` script runs `scripts/deploy-migrate.ts`, using `DATABASE_URL_UNPOOLED` when set, otherwise `DATABASE_URL`). If the migration fails, the deployment fails and the previous version stays live. Preview deployments never migrate. The same step then seeds the curriculum (edits made in the admin area are kept). This only works if the project's Build Command in Vercel is left at its default.

## 3. Deploy on Vercel

1. Push the repository to GitHub and import it in Vercel (framework preset: Next.js; the default build command `npm run build` validates the curriculum before building).
2. Add environment variables for the **Production** environment:

   | Name | Value |
   | --- | --- |
   | `DATABASE_URL` | the **pooled** connection string |
   | `BETTER_AUTH_SECRET` | your generated secret |
   | `BETTER_AUTH_URL` | the production URL, e.g. `https://your-app.vercel.app` |
   | `CONTACT_EMAIL`, `SITE_OWNER` | the address and name shown in the Privacy Policy and Terms for questions and data requests (without an address, those pages point to Report a problem) |
   | `ADMIN_EMAILS` | your email (for example your Gmail), to get the admin area and its accounts list |
   | `SMTP_USER`, `SMTP_PASS` | optional, for password reset through Gmail: the Gmail address and a Google App password (needs 2-step verification) |
   | `RESEND_API_KEY`, `EMAIL_FROM` | optional, for password reset through Resend instead (needs a verified domain) |

3. Deploy, then open `https://your-app/api/v1/health`. It returns `{"ok":true,…}` when the app can reach the database.
4. Create your account on the site. If your email is in `ADMIN_EMAILS`, the admin area appears in the sidebar.

Put the Vercel functions in the region closest to the database (Project → Settings → Functions).

Preview deployments get their own URLs. Better Auth only accepts sign-ins from `BETTER_AUTH_URL`, so signing in on a preview needs that preview's URL in its own `BETTER_AUTH_URL`; give previews a separate database rather than production's. The simplest policy is to use previews for checking public pages only.

## Self-hosting

On any server with Node.js 20.9 or newer and access to PostgreSQL:

```bash
npm ci
npm run db:setup        # with DATABASE_URL set
npm run build
npm start               # listens on port 3000; set PORT to change it
```

Run it behind a reverse proxy that terminates HTTPS, and set `BETTER_AUTH_URL` to the public `https://` address. Session cookies are marked `Secure` in production, so plain HTTP will not keep users signed in.

## Operations

- **Health**: `GET /api/v1/health` checks database connectivity and reveals nothing else.
- **Backups**: use your provider's point-in-time restore (Neon and Supabase both offer it). Learner data lives only in the database.
- **Content changes**: edit `src/curriculum`, run `npm run validate:curriculum`, deploy, then `npm run db:seed` against production. Or edit in the admin area, which takes effect immediately.
- **Schema changes**: edit `src/server/db/schema.ts`, run `npm run db:generate`, commit the new file in `drizzle/`, then `npm run db:migrate` against production before or together with the deploy.
- **Secrets**: rotating `BETTER_AUTH_SECRET` signs everyone out.
