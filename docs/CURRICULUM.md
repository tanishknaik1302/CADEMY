# Curriculum authoring

All teaching content is TypeScript in `src/curriculum`. It is validated before every build and seed, and seeded into the database, where admins can also edit it.

```
src/curriculum/
  structure.ts          5 courses (levels) and 24 modules
  skills/               102 skills in 20 categories, each with a short lesson
  projects/level*.ts    150 projects in teaching order (P-001 … P-150)
  quizzes.ts            12 quizzes
  assessments.ts        the placement test
  achievements.ts       achievements (rules in src/server/engine/achievements.ts)
  define.ts             authoring helpers
  geometry.ts           geometry helpers for expected values
  validate.ts           the validator
```

Project numbers come from the order in `projects/index.ts`. After reordering, run `npx tsx scripts/check-refs.ts` to see every "P-123" reference with the title it now points to.

## Accuracy rules

The curriculum teaches people a real tool and real engineering, so:

- **Onshape specifics** (tool names, options, shortcuts, menu locations) are checked against Onshape's official help (<https://cad.onshape.com/help/>) before they are written. Shortcut keys come from the official list: <https://cad.onshape.com/help/Content/shortcut_keys.htm>.
- **Standard values** name their standard: ISO 273 clearance holes, ISO 286 fit tolerances, ISO 4032 nuts, DIN 6885 keys, and so on. Rules of thumb (rib thickness, overhang angles, hole-to-bend distances) are called rules of thumb, and the text says the supplier's or fabricator's own guide wins.
- **Checks never overclaim.** The academy cannot open Onshape documents. It compares numbers the learner reports; a matching volume confirms overall sizes, not the position of every feature.

## Anatomy of a project

Projects are built with `project()` from `define.ts`. The important fields:

| Field | Purpose |
| --- | --- |
| `slug`, `title`, `module` | Identity and place in the course |
| `type` | part, assembly, sheet_metal, surface, drawing, debugging, design_intent or capstone |
| `independence` | tutorial, guided, partial, independent, challenge or capstone |
| `difficulty`, `minutes`, `parts` | 1–10, estimated time, parts count |
| `skills` | `introduces`, `practices`, `applies` (the roles weight mastery evidence) |
| `prerequisites`, `related` | Earlier projects this builds on; projects worth seeing next |
| `summary`, `brief` | The card text and the problem statement |
| `requirements`, `constraints`, objectives | What must be true of the result |
| `dimensions` | The dimension table: the single source of every number |
| `steps` | Tutorial/guided: at least 3; partial: 2–8 milestones; independent and above: none |
| `hints` | Exactly four: conceptual → strategy → feature-level → specific |
| `checklist` | Self-checks; `deliverables` must be ticked before completion (required for challenges and capstones) |
| `evidence` | Measurements or links the learner reports, with tolerances |
| `solution`, `extensions`, `commonMistakes` | Shown after completion or on request |
| `drawing` | Optional dimensioned schematic |
| `checks` | Engineering sanity checks evaluated by the validator |

### Numbers: the dimension table

Every number appears once, in `dims({...})`, with a kind (`L` length, `A` angle, `N` count, `R` ratio, `M` mass). Text refers to it as `{{dim:key}}`; drawing labels use `{key}`. The app renders the value in the learner's units (metric or imperial, with the canonical metric value alongside).

Expected values (volumes, flat lengths, center distances…) are **computed in code** from the table, never typed. When worked numbers appear in a solution, add a `check()` that recomputes them so the text cannot drift from the maths.

Other text tokens: `{{skill:slug}}` links a lesson, `[[Shift+E]]` shows a keyboard shortcut, and `**Extrude**` marks an Onshape tool or option name.

### Drawings

`drawing.views[].items` is a list of compact primitives (canonical mm, y up), defined in `types.ts`:

`r` rectangle · `rr` rounded rectangle · `c` circle · `a` arc · `l` line · `cl` centerline · `p` polyline · `ng` polygon · `sl` slot · `el` ellipse · `cm` center mark · `hatch` section fill · `dh`/`dv` horizontal/vertical dimension · `dd`/`dr` diameter/radius leader · `da` angle · `ld` leader note · `t` text.

A dimension annotation must name exactly one dimension-table entry, and the validator measures the geometry to confirm it matches. Draw what the learner needs to see; leave unknowns the project asks for as text (`h = ?`).

### Evidence

Helpers in `define.ts` build evidence specs: `volumeEvidence` (±0.5 % by default), `lengthEvidence`, `angleEvidence`, `countEvidence`, `ratioEvidence`, `massEvidence` and `urlEvidence`. Give each an expected value and tolerance, or a `min`/`max` range when the learner chooses the value within limits. Mark only what a learner can actually measure in Onshape as required.

## Skills, lessons, quizzes

- A skill must be **introduced** by a project before any project practises or applies it; the lesson is shown in that project's module.
- Quiz questions are written with `mc(id, skill, difficulty, prompt, correct, wrong[], explanation)`. It places the correct answer at a position derived from the id, so answers are spread across positions without hand-placing. Every question needs an explanation that teaches, not just the answer.
- The placement test has five questions per level. A level counts as known at 75 %, placement stops at the first gap, and it never places anyone beyond level 4.

## Workflow

1. Edit the source.
2. `npm run validate:curriculum` until it reports no errors or warnings.
3. `npx tsx scripts/check-refs.ts` if project order changed.
4. `npm run curriculum:matrix` to refresh `docs/CURRICULUM_MATRIX.md`.
5. `npm run db:seed` (stop the dev server first when using PGlite).
