import type { Metadata } from 'next';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { EmptyState, Panel } from '@/components/ui';
import { listPlacementAdmin, listQuestionsAdmin, listSkillsAdmin } from '@/server/services/admin';
import { FieldsRow } from '../FieldsRow';
import { PublishToggle } from '../PublishToggle';
import { QuestionEditor } from './QuestionEditor';

export const metadata: Metadata = { title: 'Admin: quiz questions' };
export const dynamic = 'force-dynamic';

export default async function AdminQuestionsPage() {
  const [quizzes, placement, skills] = await Promise.all([listQuestionsAdmin(), listPlacementAdmin(), listSkillsAdmin()]);
  const skillOptions = skills.map((sk) => ({ slug: sk.slug, name: sk.name }));
  return (
    <>
      <PageHeader eyebrow={<span>Curriculum admin</span>} title="Quiz questions" lede="Each question needs a single correct answer and an explanation that teaches, not just confirms." />
      <PageBody>
        {quizzes.length === 0 ? <EmptyState title="No quizzes">Seed the curriculum to load them.</EmptyState> : null}
        {quizzes.map((q) => (
          <Panel key={q.slug} title={`L${q.level} · ${q.title}`} meta={<PublishToggle kind="quiz" slug={q.slug} published={q.published} />}>
            <div className="stack" style={{ gap: 8 }}>
              <FieldsRow
                endpoint={`/api/v1/admin/quizzes/${q.slug}`}
                name={q.title}
                fields={[
                  { key: 'title', label: 'Quiz title', value: q.title },
                  { key: 'description', label: 'Description', value: q.description, rows: 2 },
                ]}
              />
              {q.questions.map((x, i) => (
                <QuestionEditor
                  key={x.id}
                  index={i}
                  skills={skillOptions}
                  question={{ id: x.id, prompt: x.prompt, choices: x.choices, answerIndex: x.answerIndex, explanation: x.explanation, skillSlug: x.skillSlug, difficulty: x.difficulty }}
                />
              ))}
            </div>
          </Panel>
        ))}
        {placement.map((a) => (
          <Panel key={a.slug} title={`Placement · ${a.title}`} meta={`${a.questions.length} questions`}>
            <div className="stack" style={{ gap: 8 }}>
              <p className="faint" style={{ margin: 0, fontSize: 13.5 }}>
                The level on each question sets which level a correct answer counts towards when the test places a learner.
              </p>
              {a.questions.map((x, i) => (
                <QuestionEditor
                  key={x.id}
                  kind="placement"
                  index={i}
                  skills={skillOptions}
                  question={{ id: x.id, prompt: x.prompt, choices: x.choices, answerIndex: x.answerIndex, explanation: x.explanation, skillSlug: x.skillSlug, difficulty: x.level }}
                />
              ))}
            </div>
          </Panel>
        ))}
      </PageBody>
    </>
  );
}
