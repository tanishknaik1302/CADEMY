# Testing

```bash
npm test              # unit + integration (Vitest)
npm run test:e2e      # browser smoke tests (Playwright)
npm run check         # typecheck, lint, tests and production build
```

## Unit tests

Next to the code they test (`*.test.ts` under `src/`). They cover the pure parts of the app:

- `src/server/engine`: mastery and skill states, spaced review, recommendations, weak-skill plans, challenge picking, placement scoring, progress rules and achievements;
- `src/lib`: measurement checking (tolerances, ranges, unit slips), unit formatting and parsing, Onshape link parsing and the sign-in redirect guard;
- `src/curriculum`: the published curriculum validates with no errors or warnings, and the validator catches the mistakes it exists for (drawings that disagree with the dimension table, unknown tokens, steps in challenges, skills practised before they are introduced, prerequisites out of order, failed engineering checks).

## Integration tests

In `tests/integration`. Each file starts an in-memory PGlite database, applies the real migrations, seeds the full curriculum and runs services against it:

- **progress**: start → steps → hints in order → blocked completion → evidence → completion, skill updates, restarts, and rejection of unknown steps, checklist items, evidence fields and non-Onshape links;
- **ownership**: one user can never read, change or delete another user's portfolio entries, images or notes;
- **assessments**: quizzes hide answers until submission, score correctly and credit skills; the placement test places correctly and never above level 4;
- **api**: route handlers enforce sessions, same-origin writes, input validation, the JSON envelope, per-user access and admin-only routes. Only the session lookup is replaced (by a test header); everything else runs for real.

Helpers live in `tests/support/db.ts`.

## End-to-end smoke tests

In `e2e/`, run by Playwright against the dev server (started automatically, or reused if one is running on port 3000). They check the public pages, the sign-in redirect, the API's unauthenticated response and the health check.

By default they use the Microsoft Edge that ships with Windows, so no browser download is needed. On other systems:

```bash
npx playwright install chromium
PLAYWRIGHT_CHANNEL=chromium npm run test:e2e
```

## Curriculum checks

`npm run validate:curriculum` runs on every build and seed. Besides structure, it checks that every `{{dim:…}}` and `{…}` token exists, every dimension annotation in a drawing measures the value it names, evidence has tolerances, skills are introduced before they are used, prerequisites come earlier, and each project's own engineering checks pass.

`npx tsx scripts/check-refs.ts` lists every "P-123" reference in project text with the title it points to; run it after reordering projects.
