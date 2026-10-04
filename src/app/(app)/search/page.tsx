import type { Metadata } from 'next';
import Link from 'next/link';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { DifficultyGauge, EmptyState, Panel, Tag } from '@/components/ui';
import { INDEPENDENCE_LABEL, TYPE_LABEL, formatMinutes } from '@/lib/format';
import { requireUser } from '@/server/auth/session';
import { getContentIndex } from '@/server/services/content';
import { search, searchQuerySchema } from '@/server/services/catalog';
import { SearchBox } from './SearchBox';
import s from './search.module.css';

export const metadata: Metadata = { title: 'Search' };

type Params = Record<string, string | string[] | undefined>;

function parse(params: Params) {
  const flat = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]).filter(([, v]) => v !== undefined && v !== ''));
  const parsed = searchQuerySchema.safeParse(flat);
  if (parsed.success) return { query: parsed.data, invalid: false };
  // Drop only the invalid fields rather than the whole query.
  const bad = new Set(parsed.error.issues.map((i) => String(i.path[0])));
  const retry = searchQuerySchema.safeParse(Object.fromEntries(Object.entries(flat).filter(([k]) => !bad.has(k))));
  return { query: retry.success ? retry.data : searchQuerySchema.parse({}), invalid: true };
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireUser('/search');
  const params = await searchParams;
  const { query, invalid } = parse(params);
  const filtered = Boolean(query.q || query.level || query.minDifficulty || query.maxDifficulty || query.maxMinutes || query.type || query.skill || query.independence);
  // The project filters stay folded until one is in use.
  const filterCount = [query.level, query.minDifficulty, query.maxDifficulty, query.maxMinutes, query.type, query.skill, query.independence].filter((x) => x !== undefined && x !== '').length;
  const [results, index] = await Promise.all([search(query), getContentIndex()]);
  const skills = [...index.skills.values()].map((sk) => ({ slug: sk.slug, name: sk.name, category: sk.categoryName }));

  return (
    <>
      <PageHeader title="Search" lede="Find projects, lessons and skills by name, Onshape feature or topic." />
      <PageBody>
        <form action="/search" role="search" className={s.form}>
          <SearchBox defaultValue={query.q} />
          <details className={s.filterBox} open={filterCount > 0}>
            <summary>
              Filter projects <span className="faint">{filterCount ? `(${filterCount} on)` : 'by level, difficulty, time, type, guidance or skill'}</span>
            </summary>
          <div className={s.filters}>
            <label>
              <span className="label">Level</span>
              <select name="level" defaultValue={query.level ?? ''}>
                <option value="">Any</option>
                {[1, 2, 3, 4, 5].map((l) => (
                  <option key={l} value={l}>
                    Level {l}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="label">Difficulty from</span>
              <select name="minDifficulty" defaultValue={query.minDifficulty ?? ''}>
                <option value="">1</option>
                {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="label">to</span>
              <select name="maxDifficulty" defaultValue={query.maxDifficulty ?? ''}>
                <option value="">10</option>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="label">Time</span>
              <select name="maxMinutes" defaultValue={query.maxMinutes ?? ''}>
                <option value="">Any</option>
                <option value="30">≤ 30 min</option>
                <option value="60">≤ 1 h</option>
                <option value="120">≤ 2 h</option>
                <option value="240">≤ 4 h</option>
              </select>
            </label>
            <label>
              <span className="label">Type</span>
              <select name="type" defaultValue={query.type ?? ''}>
                <option value="">Any</option>
                {Object.entries(TYPE_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="label">Guidance</span>
              <select name="independence" defaultValue={query.independence ?? ''}>
                <option value="">Any</option>
                {Object.entries(INDEPENDENCE_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label className={s.wide}>
              <span className="label">Skill</span>
              <select name="skill" defaultValue={query.skill ?? ''}>
                <option value="">Any</option>
                {[...new Set(skills.map((x) => x.category))].map((cat) => (
                  <optgroup key={cat} label={cat}>
                    {skills
                      .filter((x) => x.category === cat)
                      .map((x) => (
                        <option key={x.slug} value={x.slug}>
                          {x.name}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </label>
          </div>
          <div className="row">
            <button type="submit" className={`${s.submit} drafted drafted-fill`}>
              Apply
            </button>
            {filtered ? <Link href="/search">Clear all</Link> : null}
          </div>
          </details>
        </form>

        {invalid ? <p className="faint">Some filters in the address were not valid and were ignored.</p> : null}

        {results.skills.length || results.lessons.length || results.categories.length ? (
          <div className="grid-2">
            {results.skills.length || results.categories.length ? (
              <Panel title="Skills" meta={`${results.skills.length}`}>
                <ul className={s.plain}>
                  {results.skills.map((sk) => (
                    <li key={sk.slug}>
                      <Link href={`/skills/${sk.slug}`}>{sk.name}</Link> <span className="faint">· {sk.category}</span>
                    </li>
                  ))}
                  {results.categories.map((c) => (
                    <li key={c.slug}>
                      <Link href={`/skills#cat-${c.slug}`}>{c.name}</Link> <span className="faint">· category</span>
                    </li>
                  ))}
                </ul>
              </Panel>
            ) : null}
            {results.lessons.length ? (
              <Panel title="Lessons" meta={`${results.lessons.length}`}>
                <ul className={s.plain}>
                  {results.lessons.map((l) => (
                    <li key={l.slug}>
                      <Link href={`/lessons/${l.slug}`}>{l.title}</Link>
                      <div className="faint" style={{ fontSize: 13 }}>
                        {l.summary}
                      </div>
                    </li>
                  ))}
                </ul>
              </Panel>
            ) : null}
          </div>
        ) : null}

        <Panel title="Projects" meta={results.projectTotal > results.projects.length ? `showing ${results.projects.length} of ${results.projectTotal}` : `${results.projectTotal}`} flush>
          {results.projects.length ? (
            <ul className={s.results}>
              {results.projects.map((p) => (
                <li key={p.slug}>
                  <span className="num faint" style={{ fontSize: 12.5 }}>
                    {p.code}
                  </span>
                  <Link href={`/projects/${p.slug}`}>{p.title}</Link>
                  <span className={s.tags}>
                    <Tag>L{p.level}</Tag>
                    <Tag tone={p.independence === 'capstone' || p.independence === 'challenge' ? 'amber' : undefined}>{INDEPENDENCE_LABEL[p.independence]}</Tag>
                    {p.type !== 'part' ? <Tag>{TYPE_LABEL[p.type]}</Tag> : null}
                  </span>
                  <DifficultyGauge value={p.difficulty} />
                  <span className="num faint" style={{ fontSize: 12.5 }}>
                    {formatMinutes(p.minutes)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div style={{ padding: 14 }}>
              <EmptyState title="No projects match">Loosen a filter, or search for an Onshape feature name such as “loft”, “mate connector” or “flange”.</EmptyState>
            </div>
          )}
        </Panel>
      </PageBody>
    </>
  );
}
