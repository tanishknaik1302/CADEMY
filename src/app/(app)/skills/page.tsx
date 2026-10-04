import type { Metadata } from 'next';
import Link from 'next/link';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { StateBadge, Tag, Why } from '@/components/ui';
import { requireUser } from '@/server/auth/session';
import { getSkillTree } from '@/server/services/catalog';
import s from './skills.module.css';

export const metadata: Metadata = { title: 'Skills' };

const LEGEND: { state: string; available?: boolean; rule: string }[] = [
  { state: 'locked', rule: 'Not reached yet: the project that introduces it has prerequisites you have not done.' },
  { state: 'locked', available: true, rule: 'Not started, but the project that introduces it is within reach.' },
  { state: 'learning', rule: 'Opened in a lesson or a project; no completed work yet.' },
  { state: 'practicing', rule: 'Some evidence from completed projects, quizzes or placement.' },
  { state: 'competent', rule: 'Solid evidence, including at least one independent completion.' },
  { state: 'advanced', rule: 'Two independent completions, one at difficulty 6 or higher.' },
  { state: 'mastered', rule: 'Three independent completions, one at difficulty 8 or higher, and no recent struggle.' },
];

const BAR = [
  { state: 'mastered', color: 'var(--ok)' },
  { state: 'advanced', color: 'var(--hi)' },
  { state: 'competent', color: 'var(--text)' },
  { state: 'practicing', color: 'var(--accent)' },
  { state: 'learning', color: 'var(--text-3)' },
  { state: 'locked', color: 'var(--line-2)' },
];

export default async function SkillsPage() {
  const user = await requireUser('/skills');
  const tree = await getSkillTree(user.id);
  const all = tree.flatMap((c) => c.skills);
  const count = (state: string, available?: boolean) => all.filter((x) => x.state === state && (state !== 'locked' || available === undefined || x.available === available)).length;
  const strong = all.filter((x) => ['competent', 'advanced', 'mastered'].includes(x.state)).length;

  return (
    <>
      <PageHeader title="Skills" lede={`${strong} of ${all.length} skills at Competent or better.`} />
      <PageBody>
        <div className={s.summary}>
          <div className={s.bar} role="img" aria-label={BAR.map((b) => `${count(b.state)} ${b.state}`).join(', ')}>
            {BAR.map((b) => (count(b.state) ? <span key={b.state} style={{ flexGrow: count(b.state), background: b.color }} /> : null))}
          </div>
          <ul className={s.counts}>
            {BAR.filter((b) => count(b.state) > 0).map((b) => (
              <li key={b.state}>
                <StateBadge state={b.state} /> <span className="num">{count(b.state)}</span>
              </li>
            ))}
          </ul>
          <Why label="Why don't lessons and quizzes raise my skills?">
            Reading a lesson or passing a quiz shows you know about a tool; using it to finish a project shows you can apply it. So quizzes and the placement test can take a skill as far as
            Practicing, and everything above that comes only from completed projects.
          </Why>
          <details className={s.explain}>
            <summary>What do the states mean?</summary>
            <ul className={s.legend}>
              {LEGEND.map((l) => (
                <li key={`${l.state}${l.available ? '-a' : ''}`}>
                  <StateBadge state={l.state} available={l.available} />
                  <span className={s.rule}>{l.rule}</span>
                </li>
              ))}
            </ul>
            <p className="faint" style={{ fontSize: 13 }}>
              A completion is independent when you did not open the solution and needed at most the first one or two hints (the exact cut-off also reflects the confidence you report).
            </p>
          </details>
        </div>

        {/* One fold per category; the ones with something in progress or within reach start open. */}
        <div className={s.cats}>
          {tree.map((cat) => {
            const strongHere = cat.skills.filter((x) => ['competent', 'advanced', 'mastered'].includes(x.state)).length;
            const active = cat.skills.some((x) => (x.state !== 'locked' && x.state !== 'mastered') || x.available || x.due || x.weak);
            return (
              <details key={cat.slug} className={s.cat} open={active}>
                <summary className={s.catHead}>
                  <span className={s.catName}>{cat.name}</span>
                  <span className={s.catBar} aria-hidden="true">
                    <span style={{ width: `${cat.skills.length ? (strongHere / cat.skills.length) * 100 : 0}%` }} />
                  </span>
                  <span className={s.catCount}>
                    {strongHere} of {cat.skills.length}
                  </span>
                </summary>
                <ul className={s.skills}>
                  {cat.skills.map((sk) => (
                    <li key={sk.slug} data-state={sk.state} data-available={sk.available || undefined}>
                      <Link href={`/skills/${sk.slug}`} className={s.skillName}>
                        {sk.name}
                      </Link>
                      <span className={s.skillMeta}>
                        {sk.weak ? <Tag tone="bad">Needs work</Tag> : null}
                        {sk.due ? <Tag tone="amber">Review</Tag> : null}
                        {sk.state !== 'locked' || sk.available ? <StateBadge state={sk.state} available={sk.available} /> : <span className="visually-hidden">Locked</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </div>
      </PageBody>
    </>
  );
}
