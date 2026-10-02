import Image from 'next/image';
import Link from 'next/link';
import { DrawingSheet } from '@/components/drawing/DrawingSheet';
import { Alert, ButtonLink } from '@/components/ui';
import { courses, modules, projects, skills } from '@/curriculum';
import { INDEPENDENCE_LABEL, formatMinutes } from '@/lib/format';
import s from './public.module.css';

const STEPS = [
  {
    title: 'Read the brief and the drawing',
    body: 'Every project has a purpose, requirements and a dimension table in millimetres (or inches, converted exactly). Parts with definite geometry also come with a dimensioned drawing.',
  },
  {
    title: 'Model it in Onshape',
    body: 'In your own Onshape account, in another tab. Early projects explain every click; later ones give milestones, then only requirements.',
  },
  {
    title: 'Verify it',
    body: 'Tick the checklist and enter what Onshape measures: volume, a distance, an angle. The academy compares each value with the specification and its tolerance.',
  },
  {
    title: 'See what it did for your skills',
    body: 'Completing a project updates the skills it exercised. How much it counts depends on the difficulty and on how much help you used.',
  },
];

export default async function LandingPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  const sample = projects.find((p) => p.slug === 'v-belt-pulley') ?? projects.find((p) => p.drawing);
  const byLevel = courses.map((c) => {
    const mods = modules.filter((m) => m.course === c.slug);
    const list = projects.filter((p) => mods.some((m) => m.slug === p.module));
    return { course: c, modules: mods, count: list.length, first: list[0], last: list[list.length - 1] };
  });
  const totalMinutes = projects.reduce((a, p) => a + p.minutes, 0);

  return (
    <>
      {deleted ? (
        <div className={s.narrow}>
          <Alert tone="ok">Your account and all of its data have been deleted.</Alert>
        </div>
      ) : null}

      <section className={s.hero} aria-labelledby="hero-h">
        <div className={s.heroText}>
          <span className={s.eyebrow}>A mechanical CAD curriculum for Onshape</span>
          <h1 id="hero-h" className={s.heroTitle}>
            Learn Onshape by building {projects.length} dimensioned parts, assemblies and drawings.
          </h1>
          <p className={s.lede}>
            Five levels, in teaching order: from your first sketch to engineering assignments you plan and document yourself. Each project tells you why it exists, what it teaches, and how to
            check that your model is right.
          </p>
          <div className="row" style={{ gap: 12 }}>
            <ButtonLink href="/sign-up" variant="primary">
              Create a free account
            </ButtonLink>
            <ButtonLink href="/curriculum">Browse the curriculum</ButtonLink>
          </div>
          <dl className={s.facts}>
            <div>
              <dt>Projects</dt>
              <dd>{projects.length}</dd>
            </div>
            <div>
              <dt>Skills taught</dt>
              <dd>{skills.length}</dd>
            </div>
            <div>
              <dt>Levels</dt>
              <dd>{courses.length}</dd>
            </div>
            <div>
              <dt>Modelling time</dt>
              <dd>≈ {Math.round(totalMinutes / 60)} h</dd>
            </div>
          </dl>
        </div>
        <figure className={`${s.logoSheet} ticks`}>
          <div className={s.logoField}>
            <span className={s.dimTop} aria-hidden="true">
              <span>{projects.length} projects</span>
            </span>
            <span className={s.dimSide} aria-hidden="true">
              <span>{courses.length} levels</span>
            </span>
            <Image src="/brand/logo.png" alt="CAD Academy logo" width={588} height={566} priority className={s.logoImg} />
          </div>
          <figcaption className={s.titleBlock}>
            <div>
              <span>Title</span>
              <strong>CAD Academy</strong>
            </div>
            <div>
              <span>Subject</span>
              <strong>CAD in Onshape</strong>
            </div>
            <div>
              <span>Dwg no.</span>
              <strong>CA-000</strong>
            </div>
            <div>
              <span>Sheet</span>
              <strong>1 of 1</strong>
            </div>
          </figcaption>
        </figure>
      </section>

      {sample?.drawing ? (
        <section className={`${s.section} ${s.split}`} aria-labelledby="print-h">
          <div className={s.splitText}>
            <h2 id="print-h">Read the print, then model it</h2>
            <p className={s.lede}>
              Parts come with a dimension table and, where the geometry is definite, a dimensioned drawing like a print handed to you at work. Switch between millimetres and inches; the numbers
              convert exactly.
            </p>
            <p className="faint">
              {sample.code} {sample.title} · Level {sample.level} · {INDEPENDENCE_LABEL[sample.independence]}
            </p>
          </div>
          <figure className={`${s.heroFigure} ticks`}>
            <DrawingSheet drawing={sample.drawing} dims={sample.dimensions} units="metric" code={sample.code} title={sample.title} compact />
          </figure>
        </section>
      ) : null}

      <section className={s.section} aria-labelledby="how-h">
        <h2 id="how-h">How a project works</h2>
        <ol className={s.process}>
          {STEPS.map((st, i) => (
            <li key={st.title}>
              <span className={s.stepNo}>{String(i + 1).padStart(2, '0')}</span>
              <h3>{st.title}</h3>
              <p>{st.body}</p>
            </li>
          ))}
        </ol>
        <p className={s.note}>
          The academy never connects to your Onshape account and cannot open your documents. It checks the values you read from Onshape&apos;s Measure and Mass properties tools, and says so on every
          project. You can paste your document link to keep it with your progress.
        </p>
      </section>

      <section className={s.section} aria-labelledby="levels-h">
        <h2 id="levels-h">Five levels</h2>
        <ol className={s.levels}>
          {byLevel.map(({ course, modules: mods, count, first, last }) => (
            <li key={course.slug}>
              <span className={s.levelNo}>{course.level}</span>
              <div className={s.levelBody}>
                <h3>
                  {course.title} <span className="faint">· {course.subtitle}</span>
                </h3>
                <p>{course.description}</p>
                <p className={s.levelMeta}>
                  {count} projects{first && last ? ` (${first.code}–${last.code})` : ''} · {mods.map((m) => m.title).join(' · ')}
                </p>
              </div>
            </li>
          ))}
        </ol>
        <div>
          <Link href="/curriculum">See every project →</Link>
        </div>
      </section>

      <section className={s.section} aria-labelledby="track-h">
        <h2 id="track-h">What the academy keeps track of</h2>
        <div className={s.features}>
          <div>
            <h3>Skills, not just ticks</h3>
            <p>
              {skills.length} skills, each with a short lesson. A skill moves from Learning to Mastered only through completed work, and the independent kind counts most.
            </p>
          </div>
          <div>
            <h3>Hints that tell you something</h3>
            <p>
              Four hints per project, from concept to specific advice, then the full solution. Using them is fine: the completion counts a little less as independent work, and the skills
              involved come back for review sooner.
            </p>
          </div>
          <div>
            <h3>Review at the right time</h3>
            <p>Skills return for review on a spaced schedule, and skills that keep needing help get a short plan: refresher lesson, guided project, then an independent one.</p>
          </div>
          <div>
            <h3>Start at the right level</h3>
            <p>Used CAD before? A placement test finds your starting level and flags gaps worth filling first. Quizzes check the reasoning behind the tools.</p>
          </div>
          <div>
            <h3>Your own work</h3>
            <p>A private portfolio for personal projects, with screenshots and Onshape links, next to the capstones you complete.</p>
          </div>
          <div>
            <h3>Your data</h3>
            <p>Export everything as JSON at any time, or delete your account and all of its data from the settings page.</p>
          </div>
        </div>
      </section>

      <section className={`${s.section} ${s.cta}`} aria-labelledby="cta-h">
        <h2 id="cta-h">Start with P-001</h2>
        <p className={s.lede}>
          {projects[0] ? `${projects[0].title}: ${formatMinutes(projects[0].minutes)}, every click explained.` : 'Every click explained.'} You need a free Onshape account in another tab.
        </p>
        <div className="row" style={{ gap: 12 }}>
          <ButtonLink href="/sign-up" variant="primary">
            Create account
          </ButtonLink>
          <ButtonLink href="https://www.onshape.com/" external>
            Onshape (opens onshape.com)
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
