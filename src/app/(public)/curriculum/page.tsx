import type { Metadata } from 'next';
import { CurriculumTree } from '@/components/learning/CurriculumTree';
import { getCurriculumTree } from '@/server/services/catalog';
import s from '../public.module.css';

export const metadata: Metadata = { title: 'Curriculum', description: 'Every project and lesson in the Onshape CAD Academy, in teaching order.' };
export const dynamic = 'force-dynamic';

export default async function PublicCurriculumPage() {
  const tree = await getCurriculumTree(null);
  const count = tree.reduce((a, c) => a + c.modules.reduce((b, m) => b + m.projects.length, 0), 0);
  return (
    <div className={s.content}>
      <header className={s.pageHead}>
        <span className={s.eyebrow}>Curriculum</span>
        <h1>{count} projects in teaching order</h1>
        <p className={s.lede}>The full sequence, with what each project introduces. Opening a project, and tracking progress, hints and measurements, needs a free account.</p>
      </header>
      <CurriculumTree tree={tree} showStatus={false} />
    </div>
  );
}
