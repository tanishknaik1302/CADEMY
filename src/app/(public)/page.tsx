import Link from 'next/link';
import { IconExternal } from '@/components/icons';
import { PrintAndModel } from '@/components/model3d/PrintAndModel';
import { JetShowcase, Stage, type StageItem } from '@/components/model3d/Stage';
import { LogoMark } from '@/components/shell/Logo';
import { Alert, ButtonLink, Why } from '@/components/ui';
import { courses, modules, projects, skills } from '@/curriculum';
import { modelFor, pickShowcase } from '@/curriculum/models';
import { INDEPENDENCE_LABEL, formatMinutes } from '@/lib/format';
import s from './public.module.css';

const STEPS = [
  { title: 'Read the brief and the drawing', points: ['Purpose, requirements and a dimension table', 'Most projects also have a dimensioned drawing', 'Easier parts also come as a 3D model'] },
  { title: 'Model it in Onshape', points: ['In your own Onshape account, in another tab', 'Early projects explain every click', 'Later ones give only requirements'] },
  { title: 'Verify it', points: ['Tick the checklist', 'Enter what Onshape measures', 'CADEMY checks each value against the specification'] },
  { title: 'See what it did for your skills', points: ['The skills the project used move up', 'By more when it was harder or done with less help'] },
];

export default async function LandingPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  const sample = projects.find((p) => p.slug === 'v-belt-pulley') ?? projects.find((p) => p.drawing);
  const byLevel = courses.map((c) => {
    const mods = modules.filter((m) => m.course === c.slug);
    const list = projects.filter((p) => mods.some((m) => m.slug === p.module));
    return { course: c, count: list.length, first: list[0], last: list[list.length - 1] };
  });
  const hours = Math.round(projects.reduce((a, p) => a + p.minutes, 0) / 60);
  const model = (slug: string) => {
    const p = projects.find((x) => x.slug === slug);
    return p ? modelFor(slug, p.dimensions) : null;
  };
  // each level as a platform with three of its parts, built from the projects' own dimensions
  const levelStage: StageItem[] = byLevel.map(({ course, count }) => ({
    id: course.slug,
    title: `Level ${course.level}`,
    sub: `${course.title} · ${count} projects`,
    href: `/curriculum#${course.slug}`,
    specs: pickShowcase(projects.filter((p) => modules.some((m) => m.course === course.slug && m.slug === p.module)).map((p) => p.slug))
      .map(model)
      .filter((m) => m !== null),
  }));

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
            Step by Step Tutorial for Learning Computer-Aided Design
          </h1>
          <p className={s.lede}>
            Five levels in teaching order, about {hours} hours of modelling, from your first sketch to engineering assignments you plan yourself.
          </p>
          <div className="row" style={{ gap: 12 }}>
            <ButtonLink href="/sign-up" variant="primary">
              Create a free account
            </ButtonLink>
            <ButtonLink href="/curriculum">Browse the curriculum</ButtonLink>
          </div>
        </div>
        <figure className={s.logoCard}>
          {/* the jet from the logo in 3D; the logo itself on narrow screens and without WebGL */}
          <JetShowcase
            stageClassName={s.jetStage}
            fallback={<LogoMark size={320} className={s.logoMark} />}
            narrow={<LogoMark size={320} className={s.logoMark} />}
            caption={<figcaption className={s.jetCaption}>The jet from our logo, modelled in CAD · Drag to turn it</figcaption>}
          />
        </figure>
      </section>

      {sample?.drawing ? (
        <section className={`${s.section} ${s.split}`} aria-labelledby="print-h">
          <div className={s.splitText}>
            <h2 id="print-h">Read the print, then model it</h2>
            <ul className={`points ${s.lede}`}>
              <li>Drawings follow standard practice: third-angle views at one scale</li>
              <li>Sections where the inside matters</li>
              <li>Every dimension comes from the project&apos;s table</li>
              <li>The 3D model is built from the same numbers: turn it, then switch to the drawing</li>
            </ul>
            <p className="faint">
              {sample.code} {sample.title} · Level {sample.level} · {INDEPENDENCE_LABEL[sample.independence]}
            </p>
          </div>
          <PrintAndModel drawing={sample.drawing} dims={sample.dimensions} code={sample.code} title={sample.title} model={model(sample.slug)} />
        </section>
      ) : null}

      <section className={s.section} aria-labelledby="how-h">
        <h2 id="how-h">How a project works</h2>
        <ol className={s.process}>
          {STEPS.map((st, i) => (
            <li key={st.title}>
              <span className={s.stepNo}>{i + 1}</span>
              <h3>{st.title}</h3>
              <ul className="points">
                {st.points.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <div className={s.note}>
          <p>CADEMY checks the numbers you read from Onshape, not your document itself.</p>
          <Why label="Why not open my model directly?">
            Reading your model would mean asking for access to your Onshape account. CADEMY deliberately does not ask for that access, so it never sees your documents. Instead you read a few
            values with Onshape&apos;s Measure and Mass properties tools, and CADEMY checks them against the drawing.
          </Why>
        </div>
      </section>

      <section className={s.section} aria-labelledby="levels-h">
        <div className="spread">
          <h2 id="levels-h">Five levels</h2>
          <Link href="/curriculum">See every project →</Link>
        </div>
        <Stage items={levelStage} />
        <ol className={s.levels}>
          {byLevel.map(({ course, count, first, last }) => (
            <li key={course.slug}>
              <span className={s.levelNo}>{course.level}</span>
              <div className={s.levelBody}>
                <h3>{course.title}</h3>
                <p>{course.subtitle}.</p>
              </div>
              <span className={s.levelMeta}>
                {count} projects{first && last ? ` · ${first.code}–${last.code}` : ''}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className={s.section} aria-labelledby="track-h">
        <h2 id="track-h">What CADEMY keeps track of</h2>
        <div className={s.features}>
          <div>
            <h3>Skills, not just ticks</h3>
            <p>{skills.length} skills, each with a short lesson. They move up only through completed projects.</p>
          </div>
          <div>
            <h3>Hints that teach</h3>
            <p>Four hints per project, from the idea to the exact feature, then the full solution.</p>
          </div>
          <div>
            <h3>Review at the right time</h3>
            <p>Skills come back for review on a spaced schedule, sooner when they needed help.</p>
          </div>
          <div>
            <h3>Start at the right level</h3>
            <p>Used CAD before? A placement test finds your starting level and the gaps to fill.</p>
          </div>
          <div>
            <h3>Your own work</h3>
            <p>A private portfolio for your own designs, with screenshots and Onshape links.</p>
          </div>
          <div>
            <h3>Your data</h3>
            <p>Download everything at any time, or delete your account and all of it in Settings.</p>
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
            Create a free account
          </ButtonLink>
          <ButtonLink href="https://www.onshape.com/" external variant="ghost">
            Get Onshape <IconExternal size={14} />
            <span className="visually-hidden">(opens onshape.com in a new tab)</span>
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
