'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { DrawingSheet } from '@/components/drawing/DrawingSheet';
import { IconArrowRight, IconCheck, IconExternal, IconHint, IconLock } from '@/components/icons';
import { NotesBox } from '@/components/learning/NotesBox';
import { ModelViewer, useWebGL } from '@/components/model3d/Stage';
import { Points, renderProse, type ProseContext } from '@/components/Prose';
import { Alert, Button, ButtonLink, DifficultyGauge, ProgressRule, Segmented, StateBadge, Tag, Why } from '@/components/ui';
import type { ChecklistItemSpec, DimensionSpec, DrawingSpec, EvidenceSpec, MistakeSpec, StepSpec } from '@/curriculum/types';
import { api, ApiClientError, errorMessage } from '@/lib/api-client';
import { checkEvidence } from '@/lib/evidence';
import type { ModelSpec } from '@/lib/model3d/spec';
import { INDEPENDENCE_HELP, INDEPENDENCE_LABEL, TYPE_LABEL, formatMinutes } from '@/lib/format';
import { ONSHAPE_DOCUMENTS_URL, isOnshapeDocumentUrl } from '@/lib/onshape-url';
import { formatDimension, formatDimensionValue, unitLabel, type UnitSystem } from '@/lib/units';
import { PointList } from '@/components/PointList';
import s from './project.module.css';

interface ProgressView {
  status: 'not_started' | 'in_progress' | 'completed';
  stepsDone: number[];
  checklistDone: string[];
  evidence: Record<string, string>;
  onshapeUrl: string | null;
  hintLevel: number;
  solutionViewed: boolean;
  timesCompleted: number;
  startedAt: string | null;
  completedAt: string | null;
  percent: number;
  nextAction: string | null;
  hints: { level: number; kind: string; body: string }[];
  solution: string | null;
}

interface CompletionSummary {
  project: { slug: string; code: string; title: string };
  performance: number;
  independent: boolean;
  hintsUsed: number;
  solutionViewed: boolean;
  skills: { slug: string; name: string; role: string; before: string; after: string; evidenceGained: number }[];
  achievements: { slug: string; title: string; description: string }[];
  next: { slug: string; code: string; title: string; reason: string } | null;
  extensions: string[];
  learningObjectives: string[];
}

export interface WorkspaceProject {
  slug: string;
  code: string;
  title: string;
  level: number;
  moduleCode: string;
  moduleTitle: string;
  moduleSlug: string;
  type: string;
  difficulty: number;
  minutes: number;
  parts: number;
  revision: number;
  summary: string;
  brief: string;
  independence: string;
  learningObjectives: string[];
  engineeringObjectives: string[];
  onshapeConcepts: string[];
  requirements: string[];
  constraints: string[];
  dimensions: DimensionSpec[];
  steps: StepSpec[];
  commonMistakes: MistakeSpec[];
  checklist: ChecklistItemSpec[];
  evidence: EvidenceSpec[];
  extensions: string[];
  skills: { slug: string; name: string; role: string }[];
  prerequisites: { slug: string; code: string; title: string; completed: boolean }[];
  related: { slug: string; code: string; title: string; difficulty: number }[];
}

const HINT_KIND: Record<string, string> = { conceptual: 'Concept', strategy: 'Strategy', feature: 'Features', specific: 'Specific' };
const HINT_NEXT: Record<number, string> = { 1: 'the concept to think about', 2: 'a modelling strategy', 3: 'which features to use', 4: 'specific guidance' };
const CONFIDENCE = ['', 'I would need help again', 'Shaky', 'OK', 'Solid', 'Could teach it'];
const EVIDENCE_UNIT: Record<string, string> = { volume: 'mm³', length: 'mm', mass: 'g', angle: '°' };

/** Which section is under the reading line (about a third of the way down the viewport). */
function useActiveSection(ids: string[]) {
  const key = ids.join('|');
  const [active, setActive] = useState(ids[0] ?? '');
  useEffect(() => {
    const list = key.split('|');
    const visible = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) visible.set(e.target.id, e.isIntersecting);
        const first = list.find((id) => visible.get(id));
        if (first) setActive(first);
      },
      { rootMargin: '-30% 0px -60% 0px' },
    );
    for (const id of list) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [key]);
  return active;
}

export function ProjectWorkspace({
  project,
  drawing,
  model,
  initialProgress,
  note,
  units: initialUnits,
  skillNames,
  prev,
  next,
  bookmark,
}: {
  project: WorkspaceProject;
  drawing: DrawingSpec | null;
  /** The part in 3D, offered beside the drawing on the easier projects. */
  model: ModelSpec | null;
  initialProgress: ProgressView;
  note: string;
  units: UnitSystem;
  skillNames: Record<string, string>;
  prev: { slug: string; code: string; title: string } | null;
  next: { slug: string; code: string; title: string } | null;
  bookmark: ReactNode;
}) {
  const router = useRouter();
  const [progress, setProgress] = useState<ProgressView>(initialProgress);
  const [units, setUnits] = useState<UnitSystem>(initialUnits);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<CompletionSummary | null>(null);
  const [confirmSolution, setConfirmSolution] = useState(false);
  const [confidence, setConfidence] = useState(3);
  const [completionProblems, setCompletionProblems] = useState<{ missingDeliverables: string[]; evidenceProblems: { label: string; message: string }[] } | null>(null);
  const [evidenceDraft, setEvidenceDraft] = useState<Record<string, string>>(initialProgress.evidence);
  const [urlDraft, setUrlDraft] = useState(initialProgress.onshapeUrl ?? '');
  // Blind rebuild hides the step text; it defaults on for repeat attempts.
  const [blind, setBlind] = useState(initialProgress.timesCompleted > 0);
  const [peeked, setPeeked] = useState<Set<number>>(new Set());
  const webgl = useWebGL();
  const [view, setView] = useState<'drawing' | 'model'>('drawing');
  const showModel = Boolean(model && webgl);
  const ctx = useMemo<ProseContext>(() => ({ dims: project.dimensions, units, skillNames }), [project.dimensions, units, skillNames]);
  const P = (text: string, key = 'x') => renderProse(text, ctx, key);
  /** Explanations in point form, one sentence per bullet. */
  const Pts = (text: string, className?: string) => <Points text={text} className={className} {...ctx} />;

  const started = progress.status === 'in_progress';
  const completedBefore = progress.timesCompleted > 0;
  const noSteps = project.steps.length === 0;
  const newSkills = project.skills.filter((sk) => sk.role === 'introduces');
  // the first unticked step, the same rule the server's nextAction uses; -1 when there is none
  const currentStep = started ? project.steps.findIndex((_, i) => !progress.stepsDone.includes(i)) : -1;
  // Previous/Next already link these two
  const related = project.related.filter((r) => r.slug !== prev?.slug && r.slug !== next?.slug);

  const sections = [
    { id: 'overview', label: 'Overview' },
    { id: 'drawing', label: drawing ? 'Drawing' : 'Specification' },
    { id: 'steps', label: noSteps ? 'Approach' : 'Steps', count: noSteps ? undefined : `${progress.stepsDone.length}/${project.steps.length}` },
    // no "0/4" before any hint is used: it reads like a task to finish
    { id: 'hints', label: 'Hints', count: progress.hintLevel ? `${progress.hintLevel}/4` : undefined },
    { id: 'verify', label: 'Verify', count: `${progress.checklistDone.length}/${project.checklist.length}` },
    { id: 'solution', label: 'Solution', locked: !progress.solution },
    { id: 'notes', label: 'Notes' },
  ];
  const active = useActiveSection(sections.map((x) => x.id));

  async function run<T>(label: string, fn: () => Promise<T>): Promise<T | null> {
    setBusy(label);
    setError(null);
    try {
      return await fn();
    } catch (e) {
      setError(errorMessage(e));
      return null;
    } finally {
      setBusy(null);
    }
  }

  const start = () =>
    run('start', async () => {
      const p = await api<ProgressView>(`/api/v1/projects/${project.slug}/start`, { method: 'POST' });
      setProgress(p);
      setEvidenceDraft(p.evidence);
      setSummary(null);
      router.refresh();
    });

  const restart = () =>
    run('restart', async () => {
      const p = await api<ProgressView>(`/api/v1/projects/${project.slug}/restart`, { method: 'POST' });
      setProgress(p);
      setEvidenceDraft(p.evidence);
      setSummary(null);
      setCompletionProblems(null);
      setPeeked(new Set());
    });

  async function patch(body: Record<string, unknown>, optimistic: Partial<ProgressView>) {
    const before = progress;
    setProgress({ ...progress, ...optimistic });
    try {
      const p = await api<ProgressView>(`/api/v1/projects/${project.slug}/progress`, { method: 'PATCH', json: body });
      setProgress(p);
    } catch (e) {
      setProgress(before);
      setError(errorMessage(e));
    }
  }

  const toggleStep = (i: number) => {
    const set = new Set(progress.stepsDone);
    if (set.has(i)) set.delete(i);
    else set.add(i);
    const stepsDone = [...set].sort((a, b) => a - b);
    void patch({ stepsDone }, { stepsDone, status: 'in_progress' });
  };
  const toggleCheck = (id: string) => {
    const set = new Set(progress.checklistDone);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    const checklistDone = [...set];
    void patch({ checklistDone }, { checklistDone, status: 'in_progress' });
  };
  const saveEvidence = (id: string) => {
    const value = evidenceDraft[id] ?? '';
    if ((progress.evidence[id] ?? '') === value) return;
    void patch({ evidence: { [id]: value } }, { evidence: { ...progress.evidence, [id]: value } });
  };
  const saveUrl = () =>
    run('url', async () => {
      const value = urlDraft.trim();
      if (value && !isOnshapeDocumentUrl(value)) throw new ApiClientError('invalid_input', 'That is not an Onshape document link. Copy the address bar while your document is open: it starts with https://cad.onshape.com/documents/.', 400);
      const p = await api<ProgressView>(`/api/v1/projects/${project.slug}/progress`, { method: 'PATCH', json: { onshapeUrl: value || null } });
      setProgress(p);
    });

  const reveal = (level: number) =>
    run(`hint-${level}`, async () => {
      const p = await api<ProgressView>(`/api/v1/projects/${project.slug}/hints`, { method: 'POST', json: { level } });
      setProgress(p);
      if (level === 5) {
        setConfirmSolution(false);
        document.getElementById('solution')?.scrollIntoView({ behavior: 'smooth' });
      }
    });

  const complete = () =>
    run('complete', async () => {
      setCompletionProblems(null);
      try {
        const result = await api<CompletionSummary>(`/api/v1/projects/${project.slug}/complete`, { method: 'POST', json: { confidence } });
        setSummary(result);
        const p = await api<ProgressView>(`/api/v1/projects/${project.slug}/progress`);
        setProgress(p);
        router.refresh();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (e) {
        if (e instanceof ApiClientError && e.status === 422 && e.details && typeof e.details === 'object') {
          setCompletionProblems(e.details as { missingDeliverables: string[]; evidenceProblems: { label: string; message: string }[] });
          return;
        }
        throw e;
      }
    });

  const startButton = (size: 'md' | 'sm' = 'md', block = false) => (
    <Button variant="primary" size={size} block={block} onClick={start} busy={busy === 'start'}>
      {completedBefore ? 'Start a new attempt' : 'Start project'}
    </Button>
  );

  return (
    <div className={s.page}>
      {/* top row: breadcrumb, sequence, bookmark */}
      <div className={s.topRow}>
        <nav className={s.crumbs} aria-label="Breadcrumb">
          <Link href="/learn">Learn</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/learn/level-${project.level}`}>Level {project.level}</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/learn/level-${project.level}/${project.moduleSlug}`}>
            {project.moduleCode} {project.moduleTitle}
          </Link>
          <span aria-hidden="true">/</span>
          <span>{project.code}</span>
        </nav>
        {bookmark}
      </div>

      {/* mobile jump bar */}
      <nav className={s.jumpBar} aria-label="Project sections">
        {sections.map((x) => (
          <a key={x.id} href={`#${x.id}`} aria-current={active === x.id ? 'true' : undefined}>
            {x.label}
            {x.count ? <span className={s.count}>{x.count}</span> : null}
          </a>
        ))}
      </nav>

      <div className={s.layout}>
        {/* lead (look) and main (do) are split so the rail can sit between them on narrow screens */}
        <div className={s.lead}>
          {summary ? <CompletionReport summary={summary} onClose={() => setSummary(null)} ctx={ctx} /> : null}
          {error ? <Alert>{error}</Alert> : null}

          {/* ───────── overview: title block ───────── */}
          <section id="overview" className={s.section} aria-labelledby="project-title">
            <div className={s.header} data-tour="project-title">
              <span className={s.headCode}>{project.code}</span>
              <h1 id="project-title" className={s.headTitle}>
                {project.title}
              </h1>
              <p className={s.summary}>{P(project.summary, 'sum')}</p>
              <dl className={s.facts}>
                <div>
                  <dt>Guidance</dt>
                  <dd>{INDEPENDENCE_LABEL[project.independence]}</dd>
                </div>
                <div>
                  <dt>Type</dt>
                  <dd>
                    {TYPE_LABEL[project.type]}
                    {project.parts > 1 ? <span className={`faint ${s.nowrap}`}> · {project.parts} parts</span> : null}
                  </dd>
                </div>
                <div>
                  <dt>Difficulty</dt>
                  <dd>
                    <DifficultyGauge value={project.difficulty} /> <span className="num">{project.difficulty}/10</span>
                  </dd>
                </div>
                <div>
                  <dt>Time</dt>
                  <dd>{formatMinutes(project.minutes)}</dd>
                </div>
              </dl>
              <p className={s.guidanceNote}>{INDEPENDENCE_HELP[project.independence]}</p>
            </div>

            <div className={s.goalGrid} data-tour="project-goal">
              <div className="stack" style={{ gap: 8 }}>
                <h2 className="label">The goal</h2>
                {Pts(project.brief, 'muted')}
              </div>
              <div className="stack" style={{ gap: 8 }}>
                <h2 className="label">You will learn</h2>
                <ul className={s.bullets}>
                  {project.learningObjectives.map((o, i) => (
                    <li key={i}>{P(o, `lo${i}`)}</li>
                  ))}
                </ul>
                {project.engineeringObjectives.length ? (
                  <>
                    <h2 className="label" style={{ marginTop: 6 }}>
                      Engineering objective
                    </h2>
                    <ul className={s.bullets}>
                      {project.engineeringObjectives.map((o, i) => (
                        <li key={i}>{P(o, `eo${i}`)}</li>
                      ))}
                    </ul>
                  </>
                ) : null}
              </div>
            </div>

            {project.prerequisites.length ? (
              <p className={s.prereq}>
                <span className="label">Builds on</span>{' '}
                {project.prerequisites.map((pr, i) => (
                  <span key={pr.slug}>
                    {i > 0 ? ', ' : ''}
                    <Link href={`/projects/${pr.slug}`}>
                      {pr.code} {pr.title}
                    </Link>
                    {pr.completed ? <span className={s.done}> ✓</span> : <span className="faint"> (not done yet)</span>}
                  </span>
                ))}
              </p>
            ) : null}

            {/* reference lists, one click away so the goal and the drawing come first */}
            {project.skills.length || project.onshapeConcepts.length ? (
              <details className={s.fold}>
                <summary>Skills and Onshape features</summary>
                <div className={s.foldBody}>
                  {project.skills.length ? (
                    <div className={s.newSkills}>
                      <span className="label">{newSkills.length ? 'New in this project' : 'Skills practised'}</span>
                      <div className={s.chips}>
                        {(newSkills.length ? newSkills : project.skills).map((sk) => (
                          <Link key={sk.slug} href={`/lessons/${sk.slug}`} className={s.chip}>
                            {sk.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  {project.onshapeConcepts.length ? (
                    <p className={s.concepts}>
                      <span className="label">Onshape features used</span> {project.onshapeConcepts.join(' · ')}
                    </p>
                  ) : null}
                </div>
              </details>
            ) : null}
          </section>

          {/* ───────── the schematic ───────── */}
          <section id="drawing" className={s.section} aria-labelledby="drawing-h" data-tour="project-drawing">
            <div className={s.sectionHead}>
              <h2 id="drawing-h">{showModel && view === 'model' ? '3D model' : drawing ? 'Drawing' : 'Specification'}</h2>
              {showModel ? (
                <span data-tour="project-model">
                  <Segmented
                    label="View"
                    value={view}
                    options={[
                      { value: 'drawing', label: 'Drawing' },
                      { value: 'model', label: '3D model' },
                    ]}
                    onChange={setView}
                  />
                </span>
              ) : null}
              <Segmented
                label="Units"
                value={units}
                options={[
                  { value: 'metric', label: 'mm' },
                  { value: 'imperial', label: 'in' },
                ]}
                onChange={setUnits}
              />
            </div>
            {showModel && view === 'model' ? (
              <ModelViewer spec={model!} label={`${project.code} ${project.title}`} />
            ) : drawing ? (
              <DrawingSheet drawing={drawing} dims={project.dimensions} units={units} code={project.code} title={project.title} />
            ) : (
              <p className="muted">This project is specified by requirements and interfaces rather than a single part drawing.</p>
            )}

            <div className={s.reqGrid}>
              <div className="stack" style={{ gap: 8 }}>
                <h3 className="label">Requirements</h3>
                <ol className={s.numbered}>
                  {project.requirements.map((r, i) => (
                    <li key={i}>{P(r, `rq${i}`)}</li>
                  ))}
                </ol>
              </div>
              {project.constraints.length ? (
                <div className="stack" style={{ gap: 8 }}>
                  <h3 className="label">Constraints</h3>
                  <ul className={s.bullets}>
                    {project.constraints.map((c, i) => (
                      <li key={i}>{P(c, `cn${i}`)}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>

            {/* reference values last: the drawing already carries them */}
            {project.dimensions.length ? (
              <details className={s.fold}>
                <summary>
                  Dimension table <span className="faint">({project.dimensions.length} values)</span>
                </summary>
                <div className={s.tableScroll}>
                  <table className={s.dimTable}>
                    <thead>
                      <tr>
                        <th>Dimension</th>
                        <th className={s.right}>Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {project.dimensions.map((d) => (
                        <tr key={d.key}>
                          <td>
                            {d.label}
                            {d.note ? <div className={s.dimNote}>{d.note}</div> : null}
                          </td>
                          <td className={`${s.right} mono num`}>
                            {formatDimensionValue(d.value, d.kind, units)} <span className="faint">{unitLabel(d.kind, units)}</span>
                            {units === 'imperial' && d.kind === 'length' ? <div className={s.dimNote}>{formatDimension(d.value, 'length', 'metric')}</div> : null}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            ) : null}
          </section>
        </div>

        {/* ───────── rail: progress with the page index, then the Onshape link ───────── */}
        {/* sticky beside both columns on desktop; between the drawing and the steps on narrow screens */}
        <aside className={s.rail} aria-label="Project progress">
          <div className={s.railCard} data-tour="project-start">
            <div className="spread">
              <span className={s.railTitle}>Progress</span>
              <span className={s.railStatus}>
                {progress.status === 'completed' ? `Completed ${progress.timesCompleted}×` : progress.status === 'in_progress' ? 'In progress' : 'Not started'}
              </span>
            </div>
            <ProgressRule value={progress.percent} done={progress.status === 'completed'} label="Project progress" />
            {progress.nextAction && started ? (
              <p className={s.nextAction}>
                <span className="label">Next</span> {P(progress.nextAction, 'na')}
              </p>
            ) : null}
            {started ? (
              <div className="row" style={{ gap: 6 }}>
                <ButtonLink href="#verify" size="sm" variant="primary">
                  Verify and complete
                </ButtonLink>
                <Button size="sm" variant="ghost" onClick={restart} busy={busy === 'restart'}>
                  Restart
                </Button>
              </div>
            ) : (
              startButton('md', true)
            )}
            <nav className={s.toc} aria-label="On this page">
              <ul>
                {sections.map((x) => (
                  <li key={x.id}>
                    <a href={`#${x.id}`} aria-current={active === x.id ? 'true' : undefined}>
                      <span>
                        {x.locked ? <IconLock size={12} /> : null} {x.label}
                      </span>
                      {x.count ? <span className={s.count}>{x.count}</span> : null}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <div className={s.railCard} data-tour="project-onshape">
            <span className={s.railTitle}>Your Onshape document</span>
            <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
              <input type="url" aria-label="Your Onshape document link" placeholder="Paste the link" value={urlDraft} onChange={(e) => setUrlDraft(e.target.value)} />
              <Button size="sm" onClick={saveUrl} busy={busy === 'url'}>
                Save
              </Button>
            </div>
            <div className="row" style={{ gap: 6 }}>
              {progress.onshapeUrl ? (
                <ButtonLink href={progress.onshapeUrl} external size="sm">
                  Open it <IconExternal size={13} />
                </ButtonLink>
              ) : null}
              <ButtonLink href={ONSHAPE_DOCUMENTS_URL} external size="sm" variant="ghost">
                Onshape <IconExternal size={13} />
              </ButtonLink>
            </div>
            <PointList className="faint" style={{ fontSize: 13 }} text="Kept with your progress as a shortcut. CADEMY does not open it." />
          </div>

          <Link href={`/report?from=${encodeURIComponent(project.code + ' ' + project.title)}`} className={s.reportLink}>
            Something wrong with {project.code}? Report it
          </Link>
        </aside>

        <div className={s.main}>
          {/* ───────── steps ───────── */}
          {/* the counts for steps, hints and checks live in the rail index and the jump bar */}
          <section id="steps" className={s.section} aria-labelledby="steps-h" data-tour="project-steps">
            <div className={s.sectionHead}>
              <h2 id="steps-h">{noSteps ? 'Approach' : 'Steps'}</h2>
            </div>

            {!started ? (
              <div className={s.startStrip}>
                <p>{completedBefore ? `Completed ${progress.timesCompleted}×. Start a new attempt to practise it again; Blind rebuild is on for repeats.` : 'Start the project to tick off steps and record your checks as you go.'}</p>
                {startButton()}
              </div>
            ) : null}

            {noSteps ? (
              <div className={`stack ${s.reading}`} style={{ gap: 12 }}>
                <ul className="points muted">
                  <li>
                    This is {project.independence === 'independent' ? 'an independent project' : project.independence === 'challenge' ? 'an engineering challenge' : 'a capstone'}: there are no
                    steps.
                  </li>
                  <li>Plan your own modelling strategy from the requirements.</li>
                  <li>Hints are below when you need them.</li>
                </ul>
                <ol className={s.numbered}>
                  <li>List the parts and the interfaces between them.</li>
                  <li>Decide what drives what: layout sketches, variables, reference planes.</li>
                  <li>Order the features from skeleton to details; fillets and cosmetics last.</li>
                  <li>Decide how you will verify each requirement before you start.</li>
                </ol>
              </div>
            ) : (
              <>
                <div className={s.blindRow}>
                  <label className={s.blindToggle}>
                    <input type="checkbox" checked={blind} onChange={(e) => setBlind(e.target.checked)} />
                    <span>
                      <strong>Blind rebuild</strong> <span className="faint">hide the steps and work from the drawing</span>
                    </span>
                  </label>
                  <Why>Rebuilding from the drawing alone shows whether you can do it yourself, not just follow along. It is on by default when you repeat a project; you can still peek at one step.</Why>
                </div>
                <ol className={s.steps}>
                  {project.steps.map((st, i) => {
                    const done = progress.stepsDone.includes(i);
                    const hidden = blind && !peeked.has(i);
                    return (
                      <li key={i} data-done={done} aria-current={i === currentStep ? 'step' : undefined}>
                        <label className={s.stepCheck}>
                          <input type="checkbox" checked={done} onChange={() => toggleStep(i)} disabled={!started} aria-label={`Step ${i + 1} done`} />
                        </label>
                        <div className={s.stepNo} aria-hidden="true">
                          {done ? <IconCheck size={14} /> : i + 1}
                        </div>
                        <div className={s.stepBody}>
                          {hidden ? (
                            <div className="row" style={{ gap: 10 }}>
                              <span className="faint">Step {i + 1} hidden</span>
                              <Button size="sm" variant="ghost" onClick={() => setPeeked(new Set(peeked).add(i))}>
                                Peek
                              </Button>
                            </div>
                          ) : (
                            <>
                              <h3 className={s.stepTitle}>{P(st.title, `st${i}`)}</h3>
                              {Pts(st.body)}
                            </>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
                {started && progress.stepsDone.length === project.steps.length ? (
                  <div className={s.allDone}>
                    <IconCheck size={16} /> All steps done. Now verify the part below.
                    <a href="#verify" className={s.jump}>
                      Go to Verify <IconArrowRight size={14} />
                    </a>
                  </div>
                ) : null}
              </>
            )}
          </section>

          {/* ───────── hints ───────── */}
          <section id="hints" className={s.section} aria-labelledby="hints-h" data-tour="project-hints">
            <div className={s.sectionHead}>
              <h2 id="hints-h">Stuck? Hints</h2>
            </div>
            <div className={s.intro}>
              <PointList text="Four hints, from the idea to the exact feature, then the full solution. Try for a few minutes first." />
              <Why label="Why does using a hint matter?">
                Hints are fine to use. They lower how much this attempt counts as independent work, so the skills involved come back for review sooner, until you can do them unaided.
              </Why>
            </div>
            <div className={s.hintLadder}>
              {progress.hints.map((h) => (
                <div key={h.level} className={s.hint}>
                  <div className={s.hintHead}>
                    <IconHint size={14} /> Hint {h.level} · {HINT_KIND[h.kind] ?? h.kind}
                  </div>
                  {Pts(h.body)}
                </div>
              ))}
              {progress.hintLevel < 4 ? (
                <div>
                  <Button onClick={() => reveal(progress.hintLevel + 1)} busy={busy === `hint-${progress.hintLevel + 1}`}>
                    <IconHint size={15} /> Reveal hint {progress.hintLevel + 1}: {HINT_NEXT[progress.hintLevel + 1]}
                  </Button>
                </div>
              ) : !progress.solution ? (
                confirmSolution ? (
                  <div className={s.confirm}>
                    <PointList text="The solution explains the whole approach. Consider one more attempt first." />
                    <div className="row">
                      <Button variant="primary" onClick={() => reveal(5)} busy={busy === 'hint-5'}>
                        Show the solution
                      </Button>
                      <Button variant="ghost" onClick={() => setConfirmSolution(false)}>
                        Keep trying
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <Button onClick={() => setConfirmSolution(true)}>Show the full solution…</Button>
                  </div>
                )
              ) : null}
            </div>

            {/* help for a stuck learner, so it sits with the hints; it does not change the hint level */}
            {project.commonMistakes.length ? (
              <details className={s.fold}>
                <summary>
                  Common mistakes <span className="faint">({project.commonMistakes.length})</span>
                </summary>
                <ul className={s.mistakes}>
                  {project.commonMistakes.map((m, i) => (
                    <li key={i}>
                      <strong>{P(m.mistake, `mm${i}`)}</strong>
                      <span>{P(m.fix, `mf${i}`)}</span>
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </section>

          {/* ───────── verify: checklist, measurements, then complete ───────── */}
          <section id="verify" className={s.section} aria-labelledby="verify-h" data-tour="project-verify">
            <div className={s.sectionHead}>
              <h2 id="verify-h">Verify and complete</h2>
            </div>

            <div className="stack" style={{ gap: 8 }}>
              <h3 className="label">Checklist: tick what you have checked in Onshape</h3>
              <ul className={s.checklist}>
                {project.checklist.map((c) => {
                  const done = progress.checklistDone.includes(c.id);
                  return (
                    <li key={c.id} data-done={done}>
                      <label className={s.checkRow}>
                        <input type="checkbox" checked={done} disabled={!started} onChange={() => toggleCheck(c.id)} />
                        <span>{P(c.text, `ck${c.id}`)}</span>
                        {c.deliverable ? <Tag tone="amber">deliverable</Tag> : null}
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>

            {project.evidence.length ? (
              <div className="stack" style={{ gap: 12 }}>
                <div className={s.intro}>
                  <h3 className="label">Measurements</h3>
                  <Why label="Why do I type these in?">
                    CADEMY never opens your Onshape document: that would need access to your Onshape account, which it deliberately does not ask for. So you read each value with Onshape&apos;s
                    Measure or Mass properties tool, and CADEMY compares it with the drawing, within the tolerance shown.
                  </Why>
                </div>
                {project.evidence.map((ev) => {
                  const raw = evidenceDraft[ev.id] ?? '';
                  const result = raw.trim() ? checkEvidence(ev, raw) : null;
                  const unit = EVIDENCE_UNIT[ev.kind] ?? '';
                  return (
                    <div key={ev.id} className={s.evidence}>
                      <label htmlFor={`ev-${ev.id}`} className={s.evLabel}>
                        {P(ev.label, `evl${ev.id}`)} {ev.required ? <Tag tone="amber">required</Tag> : <span className={s.optional}>optional</span>}
                      </label>
                      <div className={s.evInput}>
                        <input
                          id={`ev-${ev.id}`}
                          type={ev.kind === 'url' ? 'url' : 'text'}
                          inputMode={ev.kind === 'url' ? 'url' : 'decimal'}
                          value={raw}
                          disabled={!started}
                          placeholder={ev.kind === 'url' ? 'https://cad.onshape.com/documents/…' : `value in ${unit || 'units'}`}
                          aria-invalid={result ? !result.ok : undefined}
                          aria-describedby={`ev-${ev.id}-help`}
                          onChange={(e) => setEvidenceDraft({ ...evidenceDraft, [ev.id]: e.target.value })}
                          onBlur={() => saveEvidence(ev.id)}
                        />
                        {unit ? <span className={s.unit}>{unit}</span> : null}
                      </div>
                      <div id={`ev-${ev.id}-help`} className={s.evHelp}>
                        {Pts(ev.help)}
                      </div>
                      {result ? (
                        <div className={result.ok ? s.evOk : s.evBad} aria-live="polite">
                          {result.ok ? <IconCheck size={14} /> : null} {result.message}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : null}

            <div className={s.completeBox}>
              {started ? (
                <div className="stack" style={{ gap: 14 }}>
                  <fieldset className={s.confidence}>
                    <legend>How confident are you that you could do this again without help?</legend>
                    <Why>Your answer, with the hints you used, sets how soon this project&apos;s skills come back for review. It does not stop you completing the project.</Why>
                    <div className={s.confidenceRow}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <label key={n} data-on={confidence === n}>
                          <input type="radio" name="confidence" value={n} checked={confidence === n} onChange={() => setConfidence(n)} />
                          <span className="num">{n}</span>
                          <span className={s.confLabel}>{CONFIDENCE[n]}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  {completionProblems ? (
                    <Alert>
                      <div className="stack" style={{ gap: 6 }}>
                        <strong>Not ready yet.</strong>
                        {completionProblems.missingDeliverables.map((d, i) => (
                          <span key={i}>Deliverable not ticked: {P(d, `md${i}`)}</span>
                        ))}
                        {completionProblems.evidenceProblems.map((d, i) => (
                          <span key={`ep${i}`}>
                            {P(d.label, `ep${i}`)}: {d.message}
                          </span>
                        ))}
                      </div>
                    </Alert>
                  ) : null}
                  <div className="row">
                    <Button variant="primary" onClick={complete} busy={busy === 'complete'}>
                      <IconCheck size={16} /> Mark project complete
                    </Button>
                    <span className="faint" style={{ fontSize: 14 }}>
                      Hints used: {progress.hintLevel}
                      {progress.solutionViewed ? ' + solution' : ''}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="spread">
                  <p className="muted">{completedBefore ? `Completed ${progress.timesCompleted}×. Start a new attempt to practise it again.` : 'Start the project to record checks and complete it.'}</p>
                  {startButton()}
                </div>
              )}
            </div>
          </section>

          {/* ───────── solution ───────── */}
          <section id="solution" className={s.section} aria-labelledby="solution-h">
            <div className={s.sectionHead}>
              <h2 id="solution-h">Solution</h2>
              {!progress.solution ? <IconLock size={16} /> : null}
            </div>
            {progress.solution ? (
              <div className="stack" style={{ gap: 14 }}>
                <div className="prose-block">
                  {progress.solution.split(/\n\n+/).map((para, i) => (
                    <Points key={i} text={para} {...ctx} />
                  ))}
                </div>
                {project.extensions.length ? (
                  <div className={s.extension}>
                    <h3 className="label">Extension challenge (no steps given)</h3>
                    <ul className={s.bullets}>
                      {project.extensions.map((x, i) => (
                        <li key={i}>{P(x, `ex${i}`)}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className={s.intro}>
                <p className="muted">Unlocks when you complete the project, or after all four hints.</p>
                <Why>Seeing the whole answer early makes it hard to tell what you could have worked out. The hints get you there step by step first.</Why>
              </div>
            )}
          </section>

          {/* ───────── notes ───────── */}
          <section id="notes" className={s.section} aria-labelledby="notes-h">
            <div className={s.sectionHead}>
              <h2 id="notes-h">Your notes</h2>
            </div>
            <NotesBox targetType="project" targetSlug={project.slug} initial={note} />
          </section>

          {related.length ? (
            <p className={s.related}>
              <span className="label">Related</span>{' '}
              {related.map((r, i) => (
                <span key={r.slug}>
                  {i > 0 ? ' · ' : ''}
                  <Link href={`/projects/${r.slug}`}>
                    {r.code} {r.title}
                  </Link>
                </span>
              ))}
            </p>
          ) : null}

          <nav className={s.sequence} aria-label="Previous and next project">
            {prev ? (
              <Link href={`/projects/${prev.slug}`} className={s.seqLink}>
                <span className="label">Previous</span>
                <span>
                  ← {prev.code} {prev.title}
                </span>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link href={`/projects/${next.slug}`} className={`${s.seqLink} ${s.seqNext}`}>
                <span className="label">Next</span>
                <span>
                  {next.code} {next.title} →
                </span>
              </Link>
            ) : null}
          </nav>
        </div>
      </div>
    </div>
  );
}

function independenceNote(summary: CompletionSummary): string {
  const hints = summary.hintsUsed ? `${summary.hintsUsed} hint${summary.hintsUsed > 1 ? 's' : ''} used` : 'no hints';
  if (summary.solutionViewed) return 'Solution used, so this counts as guided practice. Rebuild it later without help to earn independent credit.';
  if (summary.independent) return `Counts as an independent completion (${hints}).`;
  return `Not counted as independent (${hints}). Hints, a low confidence rating and skipped optional measurements each lower the score; the skills involved come back for review sooner.`;
}

function CompletionReport({ summary, onClose, ctx }: { summary: CompletionSummary; onClose: () => void; ctx: ProseContext }) {
  const pct = Math.round(summary.performance * 100);
  return (
    <section className={s.report} aria-labelledby="report-title">
      <div className={s.reportHead}>
        <div className="row" style={{ gap: 12, alignItems: 'flex-start', flexWrap: 'nowrap' }}>
          <svg className={s.reportTick} width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
            <circle cx="18" cy="18" r="16" pathLength={1} />
            <path d="M10.5 18.5l5 5 10-11" pathLength={1} />
          </svg>
          <div>
            <span className="label">Inspection report</span>
            <h2 id="report-title">
              {summary.project.code} {summary.project.title}: complete
            </h2>
          </div>
        </div>
        <Button size="sm" variant="ghost" onClick={onClose}>
          Close
        </Button>
      </div>
      <div className={s.reportGrid}>
        <div className="stack" style={{ gap: 8 }}>
          <span className="label">Independence</span>
          <p>
            <span className="num" title="100 % = no help and full confidence; 85 % or more counts as independent">
              score {pct} %
            </span>
            <br />
            {independenceNote(summary)}
          </p>
        </div>
        <div className="stack" style={{ gap: 8 }}>
          <span className="label">Skills practised · evidence gained</span>
          <ul className={s.reportSkills}>
            {summary.skills.map((sk) => (
              <li key={sk.slug}>
                <Link href={`/skills/${sk.slug}`}>{sk.name}</Link>
                <span className="row" style={{ gap: 6 }}>
                  <span className="num faint" style={{ fontSize: 12 }}>
                    +{sk.evidenceGained.toFixed(2)}
                  </span>
                  {sk.before !== sk.after ? (
                    <>
                      <StateBadge state={sk.before} /> → <StateBadge state={sk.after} />
                    </>
                  ) : (
                    <StateBadge state={sk.after} />
                  )}
                </span>
              </li>
            ))}
          </ul>
          <PointList className="faint" style={{ fontSize: 12.5 }} text="A skill reaches Practicing at 1.0 evidence. Harder projects, and projects that apply a skill rather than introduce it, add more." />
        </div>
        {summary.achievements.length ? (
          <div className="stack" style={{ gap: 8 }}>
            <span className="label">Milestones</span>
            {summary.achievements.map((a) => (
              <p key={a.slug}>
                <strong>{a.title}</strong>: {a.description}
              </p>
            ))}
          </div>
        ) : null}
        <div className="stack" style={{ gap: 8 }}>
          <span className="label">What you practised</span>
          <ul className={s.bullets}>
            {summary.learningObjectives.map((o, i) => (
              <li key={i}>{renderProse(o, ctx, `rl${i}`)}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className={s.reportFoot}>
        {summary.next ? (
          <div className="stack" style={{ gap: 6 }}>
            <span className="label">Next</span>
            <p className="muted">{summary.next.reason}</p>
            <div className="row">
              <ButtonLink href={`/projects/${summary.next.slug}`} variant="primary">
                {summary.next.code} {summary.next.title} <IconArrowRight size={16} />
              </ButtonLink>
              <ButtonLink href="/dashboard">Dashboard</ButtonLink>
            </div>
          </div>
        ) : (
          <ButtonLink href="/dashboard">Back to dashboard</ButtonLink>
        )}
        {summary.extensions[0] ? (
          <p className="faint" style={{ fontSize: 14 }}>
            Optional extension: {renderProse(summary.extensions[0], ctx, 'ext')}
          </p>
        ) : null}
      </div>
    </section>
  );
}
