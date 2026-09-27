import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { ApiError } from '@/server/api/http';
import { getProjectAdmin, listProjectsAdmin, listSkillsAdmin } from '@/server/services/admin';
import { ProjectEditor } from './ProjectEditor';

export const metadata: Metadata = { title: 'Admin: edit project' };
export const dynamic = 'force-dynamic';

export default async function AdminProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let data: Awaited<ReturnType<typeof getProjectAdmin>>;
  try {
    data = await getProjectAdmin(slug);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  const [projects, skills] = await Promise.all([listProjectsAdmin(), listSkillsAdmin()]);
  const p = data.project;
  const earlier = projects.filter((x) => x.number < p.number).map((x) => ({ slug: x.slug, label: `${x.code} ${x.title}` }));

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Link href="/admin/projects">Projects</Link>
            <span>/</span>
            <span>{p.code}</span>
            <span>/</span>
            <span>rev {p.revision}</span>
          </>
        }
        title={p.title}
        actions={<Link href={`/projects/${p.slug}`}>View as learner</Link>}
      />
      <PageBody narrow>
        <ProjectEditor
          slug={p.slug}
          initial={{
            title: p.title,
            summary: p.summary,
            brief: p.brief,
            difficulty: p.difficulty,
            estimatedMinutes: p.estimatedMinutes,
            independence: p.independence,
            published: p.published,
            learningObjectives: p.learningObjectives,
            engineeringObjectives: p.engineeringObjectives,
            requirements: p.requirements,
            constraints: p.constraints,
            extensionChallenges: p.extensionChallenges,
            onshapeConcepts: p.onshapeConcepts,
            solutionExplanation: p.solutionExplanation,
            hints: [0, 1, 2, 3].map((i) => data.hints[i] ?? ''),
            prerequisites: data.prerequisites,
            skills: data.skills,
            steps: p.steps,
            commonMistakes: p.commonMistakes,
            validationChecklist: p.validationChecklist,
          }}
          skillOptions={skills.map((sk) => ({ slug: sk.slug, name: sk.name }))}
          prerequisiteOptions={earlier}
          dimensionKeys={p.dimensions.map((d) => d.key)}
        />
      </PageBody>
    </>
  );
}
