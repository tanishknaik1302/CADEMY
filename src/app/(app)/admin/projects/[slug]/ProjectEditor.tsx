'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent, type ReactNode } from 'react';
import { IconClose, IconPlus } from '@/components/icons';
import { Alert, Button, Field, Panel } from '@/components/ui';
import { ApiClientError, api, errorMessage } from '@/lib/api-client';
import { INDEPENDENCE_LABEL } from '@/lib/format';
import s from '../../admin.module.css';

type Role = 'introduces' | 'practices' | 'applies';

export interface ProjectDraft {
  title: string;
  summary: string;
  brief: string;
  difficulty: number;
  estimatedMinutes: number;
  independence: string;
  published: boolean;
  learningObjectives: string[];
  engineeringObjectives: string[];
  requirements: string[];
  constraints: string[];
  extensionChallenges: string[];
  onshapeConcepts: string[];
  solutionExplanation: string;
  hints: string[];
  prerequisites: string[];
  skills: { slug: string; role: Role }[];
  steps: { title: string; body: string }[];
  commonMistakes: { mistake: string; fix: string }[];
  validationChecklist: { id: string; text: string; deliverable: boolean }[];
  dimensions: { key: string; label: string; value: number; note?: string }[];
  evidence: { id: string; label: string; help: string; required: boolean; expected: number | null; relTol: number | null; absTol: number | null; min: number | null; max: number | null }[];
}

/** Units the stored values use, by kind. */
const UNIT: Record<string, string> = { length: 'mm', angle: '°', mass: 'g', volume: 'mm³', count: '', ratio: '' };

const numOrNull = (v: string) => (v.trim() === '' ? null : Number(v));

const HINT_LABEL = ['Hint 1: concept', 'Hint 2: strategy', 'Hint 3: features', 'Hint 4: specific'];

const toLines = (v: string) =>
  v
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);

function Lines({ label, id, value, onChange, hint }: { label: string; id: string; value: string[]; onChange: (v: string[]) => void; hint?: ReactNode }) {
  const [text, setText] = useState(value.join('\n'));
  return (
    <Field label={label} htmlFor={id} hint={hint ?? 'One item per line.'}>
      <textarea
        id={id}
        rows={Math.min(10, Math.max(3, value.length + 1))}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(toLines(e.target.value));
        }}
      />
    </Field>
  );
}

function Rows<T>({ items, onChange, render, blank, addLabel }: { items: T[]; onChange: (v: T[]) => void; render: (item: T, update: (patch: Partial<T>) => void, i: number) => ReactNode; blank: () => T; addLabel: string }) {
  const move = (i: number, d: number) => {
    const next = [...items];
    const [x] = next.splice(i, 1);
    next.splice(i + d, 0, x!);
    onChange(next);
  };
  return (
    <div>
      {items.map((item, i) => (
        <div key={i} className={s.listRow}>
          <div className={s.listFields}>{render(item, (patch) => onChange(items.map((x, j) => (j === i ? { ...x, ...patch } : x))), i)}</div>
          <div className="row" style={{ gap: 2, flexWrap: 'nowrap' }}>
            <Button size="sm" variant="ghost" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">
              ↑
            </Button>
            <Button size="sm" variant="ghost" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="Move down">
              ↓
            </Button>
            <Button size="sm" variant="ghost" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Remove">
              <IconClose size={14} />
            </Button>
          </div>
        </div>
      ))}
      <Button size="sm" onClick={() => onChange([...items, blank()])} style={{ marginTop: 8 }}>
        <IconPlus size={14} /> {addLabel}
      </Button>
    </div>
  );
}

export function ProjectEditor({
  slug,
  initial,
  skillOptions,
  prerequisiteOptions,
  dimensionKeys,
  dimensionKinds,
  evidenceKinds,
  drawnKeys,
}: {
  slug: string;
  initial: ProjectDraft;
  skillOptions: { slug: string; name: string }[];
  prerequisiteOptions: { slug: string; label: string }[];
  dimensionKeys: string[];
  dimensionKinds: Record<string, string>;
  evidenceKinds: Record<string, string>;
  /** Sizes measured on the drawing: fixed here because the drawing is not redrawn. */
  drawnKeys: string[];
}) {
  const router = useRouter();
  const [d, setD] = useState<ProjectDraft>(initial);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ tone: 'ok' | 'error'; text: string; issues?: string[] } | null>(null);
  const [addPre, setAddPre] = useState('');
  const set = <K extends keyof ProjectDraft>(k: K, v: ProjectDraft[K]) => setD((prev) => ({ ...prev, [k]: v }));

  const nextCheckId = (deliverable: boolean) => {
    const prefix = deliverable ? 'd' : 'c';
    const used = new Set(d.validationChecklist.map((c) => c.id));
    let n = 1;
    while (used.has(`${prefix}${n}`)) n += 1;
    return `${prefix}${n}`;
  };

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      await api(`/api/v1/admin/projects/${slug}`, { method: 'PUT', json: d });
      setStatus({ tone: 'ok', text: 'Saved. The revision number went up and learners see the change within a minute.' });
      router.refresh();
    } catch (err) {
      const details = err instanceof ApiClientError && Array.isArray(err.details) ? (err.details as { path?: string; where?: string; message: string }[]).map((x) => `${x.where ?? x.path ?? ''}: ${x.message}`) : undefined;
      setStatus({ tone: 'error', text: errorMessage(err), issues: details });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={s.editor} onSubmit={save} noValidate>
      <Panel title="Basics">
        <div className="stack">
          <Field label="Title" htmlFor="title">
            <input id="title" type="text" value={d.title} onChange={(e) => set('title', e.target.value)} />
          </Field>
          <Field label="Summary" htmlFor="summary" hint="One sentence, shown in lists and search.">
            <textarea id="summary" rows={2} value={d.summary} onChange={(e) => set('summary', e.target.value)} />
          </Field>
          <Field
            label="Brief"
            htmlFor="brief"
            hint={
              <>
                Markup: **bold**, [[Shift+S]] for keys, {'{{dim:key}}'} for dimensions ({dimensionKeys.join(', ') || 'none'}), {'{{skill:slug}}'} for skill links.
              </>
            }
          >
            <textarea id="brief" rows={6} value={d.brief} onChange={(e) => set('brief', e.target.value)} />
          </Field>
          <div className={s.row2}>
            <Field label="Difficulty (1–10)" htmlFor="difficulty">
              <input id="difficulty" type="number" min={1} max={10} value={d.difficulty} onChange={(e) => set('difficulty', Number(e.target.value))} />
            </Field>
            <Field label="Estimated minutes" htmlFor="minutes">
              <input id="minutes" type="number" min={1} max={2000} value={d.estimatedMinutes} onChange={(e) => set('estimatedMinutes', Number(e.target.value))} />
            </Field>
            <Field label="Guidance" htmlFor="independence">
              <select id="independence" value={d.independence} onChange={(e) => set('independence', e.target.value)}>
                {Object.entries(INDEPENDENCE_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <label className="row" style={{ gap: 8 }}>
            <input type="checkbox" checked={d.published} onChange={(e) => set('published', e.target.checked)} />
            Published
          </label>
        </div>
      </Panel>

      <Panel title="Objectives and requirements">
        <div className="stack">
          <Lines label="Learning objectives" id="lo" value={d.learningObjectives} onChange={(v) => set('learningObjectives', v)} />
          <Lines label="Engineering objectives" id="eo" value={d.engineeringObjectives} onChange={(v) => set('engineeringObjectives', v)} />
          <Lines label="Requirements" id="rq" value={d.requirements} onChange={(v) => set('requirements', v)} />
          <Lines label="Constraints" id="cn" value={d.constraints} onChange={(v) => set('constraints', v)} />
          <Lines label="Onshape features used" id="oc" value={d.onshapeConcepts} onChange={(v) => set('onshapeConcepts', v)} />
          <Lines label="Extension challenges" id="ex" value={d.extensionChallenges} onChange={(v) => set('extensionChallenges', v)} />
        </div>
      </Panel>

      {d.dimensions.length ? (
        <Panel title="Dimensions" meta="values in mm, degrees, grams or mm³">
          <div className="stack" style={{ gap: 0 }}>
            <p className="faint" style={{ margin: '0 0 6px', fontSize: 13.5 }}>
              A changed size updates the 3D model and every {'{{dim:key}}'} in the text. Sizes measured on the drawing are locked, because its lines are not redrawn. Volume and mass answers below are
              not recalculated, so update them if a size change alters them.
            </p>
            {d.dimensions.map((dim, i) => {
              const drawn = drawnKeys.includes(dim.key);
              const kind = dimensionKinds[dim.key] ?? 'length';
              const update = (patch: Partial<ProjectDraft['dimensions'][number]>) => set('dimensions', d.dimensions.map((x, j) => (j === i ? { ...x, ...patch } : x)));
              return (
                <div key={dim.key} className={s.listRow}>
                  <div className={s.listFields}>
                    <div className="row" style={{ flexWrap: 'nowrap' }}>
                      <span className="num faint" style={{ fontSize: 12, minWidth: 90 }}>
                        {dim.key}
                      </span>
                      <input type="text" aria-label={`Label of ${dim.key}`} value={dim.label} onChange={(e) => update({ label: e.target.value })} />
                      <input
                        type="number"
                        step="any"
                        aria-label={`Value of ${dim.key}`}
                        value={Number.isFinite(dim.value) ? dim.value : ''}
                        disabled={drawn}
                        title={drawn ? 'Measured on the drawing, so fixed here' : undefined}
                        onChange={(e) => update({ value: e.target.value === '' ? Number.NaN : Number(e.target.value) })}
                        style={{ width: 120 }}
                      />
                      <span className={s.unit}>
                        {UNIT[kind] || kind}
                        {drawn ? ' · drawn' : ''}
                      </span>
                    </div>
                    <input type="text" aria-label={`Note on ${dim.key}`} placeholder="Note (optional)" value={dim.note ?? ''} onChange={(e) => update({ note: e.target.value })} />
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      ) : null}

      {d.evidence.length ? (
        <Panel title="Answers checked" meta="what learners report from Onshape">
          <div className="stack" style={{ gap: 0 }}>
            {d.evidence.map((ev, i) => {
              const kind = evidenceKinds[ev.id] ?? 'length';
              const update = (patch: Partial<ProjectDraft['evidence'][number]>) => set('evidence', d.evidence.map((x, j) => (j === i ? { ...x, ...patch } : x)));
              const num = (k: 'expected' | 'absTol' | 'min' | 'max', label: string) => (
                <label className={s.fieldLabel}>
                  <span>{label}</span>
                  <input type="number" step="any" aria-label={`${label} for ${ev.id}`} value={ev[k] ?? ''} onChange={(e) => update({ [k]: numOrNull(e.target.value) })} />
                </label>
              );
              return (
                <div key={ev.id} className={s.listRow}>
                  <div className={s.listFields}>
                    <div className="row" style={{ flexWrap: 'nowrap' }}>
                      <span className="num faint" style={{ fontSize: 12, minWidth: 90 }}>
                        {ev.id} · {kind}
                      </span>
                      <input type="text" aria-label={`Label of ${ev.id}`} value={ev.label} onChange={(e) => update({ label: e.target.value })} />
                      <label className="row" style={{ gap: 6, flexWrap: 'nowrap', fontSize: 13 }}>
                        <input type="checkbox" checked={ev.required} onChange={(e) => update({ required: e.target.checked })} />
                        required
                      </label>
                    </div>
                    <textarea aria-label={`Help for ${ev.id}`} rows={2} value={ev.help} onChange={(e) => update({ help: e.target.value })} style={{ minHeight: 0 }} />
                    {kind === 'url' ? null : (
                      <div className={s.row5}>
                        {num('expected', `Expected${UNIT[kind] ? ` (${UNIT[kind]})` : ''}`)}
                        <label className={s.fieldLabel}>
                          <span>± %</span>
                          <input
                            type="number"
                            step="any"
                            aria-label={`Relative tolerance in percent for ${ev.id}`}
                            value={ev.relTol === null ? '' : Number((ev.relTol * 100).toPrecision(10))}
                            onChange={(e) => {
                              const pct = numOrNull(e.target.value);
                              update({ relTol: pct === null ? null : Number((pct / 100).toPrecision(10)) });
                            }}
                          />
                        </label>
                        {num('absTol', `± ${UNIT[kind] || 'abs'}`)}
                        {num('min', 'Min')}
                        {num('max', 'Max')}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      ) : null}

      <Panel title="Skills" meta="introduced skills must not appear in earlier projects">
        <Rows
          items={d.skills}
          onChange={(v) => set('skills', v)}
          blank={() => ({ slug: skillOptions[0]?.slug ?? '', role: 'practices' as Role })}
          addLabel="Add skill"
          render={(item, update, i) => (
            <div className="row" style={{ flexWrap: 'nowrap' }}>
              <select aria-label={`Skill ${i + 1}`} value={item.slug} onChange={(e) => update({ slug: e.target.value })}>
                {skillOptions.map((o) => (
                  <option key={o.slug} value={o.slug}>
                    {o.name}
                  </option>
                ))}
              </select>
              <select aria-label={`Role ${i + 1}`} value={item.role} onChange={(e) => update({ role: e.target.value as Role })} style={{ width: 140 }}>
                <option value="introduces">introduces</option>
                <option value="practices">practices</option>
                <option value="applies">applies</option>
              </select>
            </div>
          )}
        />
      </Panel>

      <Panel title="Prerequisites" meta="earlier projects only">
        <div className="stack" style={{ gap: 8 }}>
          {d.prerequisites.map((p) => (
            <div key={p} className="spread">
              <span>{prerequisiteOptions.find((o) => o.slug === p)?.label ?? p}</span>
              <Button size="sm" variant="ghost" onClick={() => set('prerequisites', d.prerequisites.filter((x) => x !== p))} aria-label={`Remove ${p}`}>
                <IconClose size={14} />
              </Button>
            </div>
          ))}
          <div className="row" style={{ flexWrap: 'nowrap' }}>
            <select aria-label="Add prerequisite" value={addPre} onChange={(e) => setAddPre(e.target.value)}>
              <option value="">Add a prerequisite…</option>
              {prerequisiteOptions
                .filter((o) => !d.prerequisites.includes(o.slug))
                .map((o) => (
                  <option key={o.slug} value={o.slug}>
                    {o.label}
                  </option>
                ))}
            </select>
            <Button
              size="sm"
              disabled={!addPre}
              onClick={() => {
                set('prerequisites', [...d.prerequisites, addPre]);
                setAddPre('');
              }}
            >
              Add
            </Button>
          </div>
        </div>
      </Panel>

      <Panel title="Steps" meta={`${d.steps.length}`}>
        <Rows
          items={d.steps}
          onChange={(v) => set('steps', v)}
          blank={() => ({ title: '', body: '' })}
          addLabel="Add step"
          render={(item, update, i) => (
            <>
              <input type="text" aria-label={`Step ${i + 1} title`} placeholder="Title" value={item.title} onChange={(e) => update({ title: e.target.value })} />
              <textarea aria-label={`Step ${i + 1} body`} rows={3} placeholder="Instructions" value={item.body} onChange={(e) => update({ body: e.target.value })} />
            </>
          )}
        />
      </Panel>

      <Panel title="Hints" meta="revealed in order; the solution comes after hint 4">
        <div className="stack">
          {d.hints.map((h, i) => (
            <Field key={i} label={HINT_LABEL[i]!} htmlFor={`hint-${i}`}>
              <textarea id={`hint-${i}`} rows={2} value={h} onChange={(e) => set('hints', d.hints.map((x, j) => (j === i ? e.target.value : x)))} />
            </Field>
          ))}
          <Field label="Solution explanation" htmlFor="solution" hint="Blank line between paragraphs.">
            <textarea id="solution" rows={8} value={d.solutionExplanation} onChange={(e) => set('solutionExplanation', e.target.value)} />
          </Field>
        </div>
      </Panel>

      <Panel title="Common mistakes">
        <Rows
          items={d.commonMistakes}
          onChange={(v) => set('commonMistakes', v)}
          blank={() => ({ mistake: '', fix: '' })}
          addLabel="Add mistake"
          render={(item, update, i) => (
            <>
              <input type="text" aria-label={`Mistake ${i + 1}`} placeholder="Mistake" value={item.mistake} onChange={(e) => update({ mistake: e.target.value })} />
              <input type="text" aria-label={`Fix ${i + 1}`} placeholder="How to fix it" value={item.fix} onChange={(e) => update({ fix: e.target.value })} />
            </>
          )}
        />
      </Panel>

      <Panel title="Validation checklist" meta="deliverables must be ticked to complete">
        <Rows
          items={d.validationChecklist}
          onChange={(v) => set('validationChecklist', v)}
          blank={() => ({ id: nextCheckId(false), text: '', deliverable: false })}
          addLabel="Add check"
          render={(item, update, i) => (
            <div className="row" style={{ flexWrap: 'nowrap' }}>
              <span className="num faint" style={{ width: 34, fontSize: 12 }}>
                {item.id}
              </span>
              <input type="text" aria-label={`Check ${i + 1}`} value={item.text} onChange={(e) => update({ text: e.target.value })} />
              <label className="row" style={{ gap: 6, flexWrap: 'nowrap', fontSize: 13 }}>
                <input type="checkbox" checked={item.deliverable} onChange={(e) => update({ deliverable: e.target.checked })} />
                deliverable
              </label>
            </div>
          )}
        />
      </Panel>

      <div className={s.sticky}>
        <Button type="submit" variant="primary" busy={busy}>
          Validate and save
        </Button>
        {status ? (
          <div style={{ flex: 1, minWidth: 240 }}>
            <Alert tone={status.tone}>
              <div>
                {status.text}
                {status.issues?.length ? (
                  <ul className={s.issueList}>
                    {status.issues.map((x, i) => (
                      <li key={i}>{x}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </Alert>
          </div>
        ) : null}
      </div>
    </form>
  );
}
