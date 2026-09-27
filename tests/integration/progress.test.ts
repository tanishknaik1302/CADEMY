import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { projects } from '@/curriculum';
import type { EvidenceSpec } from '@/curriculum/types';
import { completeProject, getProjectProgress, restartProject, revealHint, startProject, updateProjectProgress } from '@/server/services/progress';
import { createTestUser, setupTestDb, teardownTestDb, type TestConnection } from '../support/db';

const DOC = 'https://cad.onshape.com/documents/0123456789abcdef01234567/w/0123456789abcdef01234567/e/0123456789abcdef01234567';

/** A value that satisfies an evidence spec exactly. */
function goodValue(e: EvidenceSpec): string {
  if (e.kind === 'url') return DOC;
  return String(e.expected ?? e.min ?? e.max);
}

// The first project with steps, a deliverable and required evidence (level 1 projects have neither).
const project = projects.find((p) => p.steps.length >= 3 && p.checklist.some((c) => c.deliverable) && p.evidence.some((e) => e.required))!;

let conn: TestConnection;
beforeAll(async () => {
  conn = await setupTestDb();
});
afterAll(async () => {
  await teardownTestDb(conn);
});

describe('project progress', () => {
  it('runs a project from start to completion and updates skills', async () => {
    const u = await createTestUser(conn, 'progress-learner');
    expect((await getProjectProgress(u.id, project.slug)).status).toBe('not_started');

    const started = await startProject(u.id, project.slug);
    expect(started.status).toBe('in_progress');
    expect(started.solution).toBeNull();

    const stepped = await updateProjectProgress(u.id, project.slug, { stepsDone: [1, 0, 1] });
    expect(stepped.stepsDone).toEqual([0, 1]);

    await expect(revealHint(u.id, project.slug, 2)).rejects.toThrow(/one at a time/);
    const hinted = await revealHint(u.id, project.slug, 1);
    expect(hinted.hints).toHaveLength(1);
    expect(hinted.hintLevel).toBe(1);

    await expect(completeProject(u.id, project.slug, { confidence: 4 })).rejects.toMatchObject({ status: 422 });

    await updateProjectProgress(u.id, project.slug, {
      evidence: Object.fromEntries(project.evidence.map((e) => [e.id, goodValue(e)])),
      checklistDone: project.checklist.map((c) => c.id),
    });
    const summary = await completeProject(u.id, project.slug, { confidence: 4 });
    expect(summary.hintsUsed).toBe(1);
    expect(summary.performance).toBeCloseTo(0.95);
    expect(summary.independent).toBe(true);
    expect(summary.skills.length).toBe(Object.values(project.skills).flat().length);
    expect(summary.skills.every((s) => s.evidenceGained > 0)).toBe(true);

    const after = await getProjectProgress(u.id, project.slug);
    expect(after.status).toBe('completed');
    expect(after.timesCompleted).toBe(1);
    expect(after.solution).not.toBeNull();
  });

  it('starts a fresh attempt on restart', async () => {
    const u = await createTestUser(conn, 'restart-learner');
    await startProject(u.id, project.slug);
    await updateProjectProgress(u.id, project.slug, { stepsDone: [0] });
    const again = await restartProject(u.id, project.slug);
    expect(again.status).toBe('in_progress');
    expect(again.stepsDone).toEqual([]);
  });

  it('rejects unknown steps, checklist items, evidence fields and non-Onshape links', async () => {
    const u = await createTestUser(conn, 'strict-learner');
    await expect(updateProjectProgress(u.id, project.slug, { stepsDone: [99] })).rejects.toMatchObject({ status: 400 });
    await expect(updateProjectProgress(u.id, project.slug, { checklistDone: ['nope'] })).rejects.toMatchObject({ status: 400 });
    await expect(updateProjectProgress(u.id, project.slug, { evidence: { nope: '1' } })).rejects.toMatchObject({ status: 400 });
    await expect(updateProjectProgress(u.id, project.slug, { onshapeUrl: 'https://example.com/model' })).rejects.toMatchObject({ status: 400 });
    const saved = await updateProjectProgress(u.id, project.slug, { onshapeUrl: DOC });
    expect(saved.onshapeUrl).toBe(DOC);
  });

  it('refuses to complete a project that was never started', async () => {
    const u = await createTestUser(conn, 'eager-learner');
    await expect(completeProject(u.id, project.slug, { confidence: 3 })).rejects.toMatchObject({ status: 409 });
  });

  it('reports unknown projects as not found', async () => {
    const u = await createTestUser(conn, 'lost-learner');
    await expect(startProject(u.id, 'no-such-project')).rejects.toMatchObject({ status: 404 });
  });
});
