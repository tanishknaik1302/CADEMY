import type { Metadata } from 'next';
import { PageBody, PageHeader } from '@/components/shell/PageHeader';
import { EmptyState, Panel } from '@/components/ui';
import { listQuestionsAdmin, listSkillsAdmin } from '@/server/services/admin';
import { PublishToggle } from '../PublishToggle';
import { QuestionEditor } from './QuestionEditor';

export const metadata: Metadata = { title: 'Admin: quiz questions' };
export const dynamic = 'force-dynamic';

export default async function AdminQuestionsPage() {
  const [quizzes, skills] = await Promise.all([listQuestionsAdmin(), listSkillsAdmin()]);
  const skillOptions = skills.map((sk) => ({ slug: sk.slug, name: sk.name }));
  return (
    <>
      <PageHeader eyebrow={<span>Curriculum admin</span>} title="Quiz questions" lede="Each question needs a single correct answer and an explanation that teaches, not just confirms." />
      <PageBody>
        {quizzes.length === 0 ? <EmptyState title="No quizzes">Seed the curriculum to load them.</EmptyState> : null}
        {quizzes.map((q) => (
          <Panel key={q.slug} title={`L${q.level} · ${q.title}`} meta={<PublishToggle kind="quiz" slug={q.slug} published={q.published} />}>
            <div className="stack" style={{ gap: 8 }}>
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
      </PageBody>
    </>
  );
}
