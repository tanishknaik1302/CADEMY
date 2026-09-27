'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { getCurriculumTree } from '@/server/services/catalog';
import { INDEPENDENCE_LABEL, TYPE_LABEL, formatMinutes } from '@/lib/format';
import { IconChevron } from '../icons';
import { DifficultyGauge, Tag } from '../ui';
import s from './curriculum.module.css';

export type CurriculumTreeData = Awaited<ReturnType<typeof getCurriculumTree>>;
type ProjectStatus = 'completed' | 'in_progress' | 'not_started';

export function StatusMark({ status }: { status: ProjectStatus }) {
  const label = status === 'completed' ? 'Completed' : status === 'in_progress' ? 'In progress' : 'Not started';
  return <span className={s.mark} data-status={status} role="img" aria-label={label} title={label} />;
}

const countDone = (projects: { status: ProjectStatus }[]) => projects.filter((p) => p.status === 'completed').length;

/**
 * Course → module → project tree. Each level is a collapsible section; the level
 * you are working on starts open, and #level-N / #module-slug links open their level.
 */
export function CurriculumTree({ tree, showStatus = true, initialOpen = 1 }: { tree: CurriculumTreeData; showStatus?: boolean; initialOpen?: number }) {
  const [open, setOpen] = useState<Set<number>>(() => new Set([initialOpen]));

  useEffect(() => {
    const apply = () => {
      const hash = decodeURIComponent(window.location.hash.slice(1));
      if (!hash) return;
      const fromLevel = /^level-(\d)$/.exec(hash)?.[1];
      const level = fromLevel ? Number(fromLevel) : tree.find((c) => c.modules.some((m) => m.slug === hash))?.level;
      if (!level) return;
      setOpen((prev) => new Set(prev).add(level));
      window.setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    };
    const frame = window.requestAnimationFrame(apply);
    window.addEventListener('hashchange', apply);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', apply);
    };
  }, [tree]);

  const toggle = (level: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(level)) next.delete(level);
      else next.add(level);
      return next;
    });

  return (
    <div className={s.tree}>
      {tree.map((c) => {
        const projects = c.modules.flatMap((m) => m.projects);
        const done = countDone(projects);
        const isOpen = open.has(c.level);
        const pct = projects.length ? (done / projects.length) * 100 : 0;
        return (
          <section key={c.slug} id={c.slug} className={s.course} data-open={isOpen}>
            <button type="button" className={s.courseHead} aria-expanded={isOpen} aria-controls={`${c.slug}-body`} onClick={() => toggle(c.level)}>
              <span className={s.courseNo} aria-hidden="true">
                {c.level}
              </span>
              <span className={s.courseText}>
                <span className={s.courseTitle}>{c.title}</span>
                <span className={s.courseSub}>{c.subtitle}</span>
              </span>
              <span className={s.courseMeta}>
                {showStatus ? (
                  <>
                    <span className={s.miniBar} aria-hidden="true">
                      <span style={{ width: `${pct}%` }} />
                    </span>
                    <span className="mono num">
                      {done}/{projects.length}
                    </span>
                  </>
                ) : (
                  <span className="mono num">{projects.length} projects</span>
                )}
              </span>
              <IconChevron size={18} />
            </button>

            <div id={`${c.slug}-body`} className="collapse" data-open={isOpen}>
              <div className="collapse-inner">
                <div className={s.courseBody}>
                  {c.description ? <p className={s.courseDesc}>{c.description}</p> : null}
                  {c.modules.map((m) => (
                    <div key={m.slug} id={m.slug} className={s.module}>
                      <div className={s.moduleHead}>
                        <h3>
                          <span className={s.moduleCode}>{m.code}</span> {m.title}
                        </h3>
                        {showStatus ? (
                          <span className="mono faint num" style={{ fontSize: 12 }}>
                            {countDone(m.projects)}/{m.projects.length}
                          </span>
                        ) : null}
                      </div>
                      {m.summary ? <p className={s.moduleSummary}>{m.summary}</p> : null}
                      <ol className={s.projects}>
                        {m.projects.map((p) => (
                          <li key={p.slug}>
                            <Link href={`/projects/${p.slug}`} className={s.row}>
                              {showStatus ? <StatusMark status={p.status} /> : <span />}
                              <span className={s.pCode}>{p.code}</span>
                              <span className={s.pTitle}>
                                <span className={s.pName}>{p.title}</span>
                                {p.introduces.length ? <span className={s.pIntro}>New: {p.introduces.join(', ')}</span> : null}
                              </span>
                              <span className={s.pTags}>
                                <Tag tone={p.independence === 'capstone' || p.independence === 'challenge' ? 'amber' : undefined}>{INDEPENDENCE_LABEL[p.independence]}</Tag>
                                {p.type !== 'part' ? <Tag>{TYPE_LABEL[p.type]}</Tag> : null}
                              </span>
                              <span className={s.pDiff}>
                                <DifficultyGauge value={p.difficulty} />
                              </span>
                              <span className={s.pMin}>{formatMinutes(p.minutes)}</span>
                            </Link>
                          </li>
                        ))}
                      </ol>
                      {m.lessons.length ? (
                        <details className={s.lessons}>
                          <summary>
                            Lessons in this module <span className="faint">({m.lessons.length})</span>
                          </summary>
                          <ul>
                            {m.lessons.map((l) => (
                              <li key={l.slug}>
                                <Link href={`/lessons/${l.slug}`} data-done={showStatus && l.completed}>
                                  {l.title}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </details>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
