import { describe, expect, it } from 'vitest';
import type { ChecklistItemSpec, EvidenceSpec, StepSpec } from '@/curriculum/types';
import { completionCheck, nextAction, percentComplete } from './progress';

const steps: StepSpec[] = [
  { title: 'Sketch', body: '' },
  { title: 'Extrude', body: '' },
  { title: 'Fillet', body: '' },
];
const checklist: ChecklistItemSpec[] = [
  { id: 'c1', text: 'Fully defined.', deliverable: false },
  { id: 'd1', text: 'Volume checked.', deliverable: true },
];
const evidence: EvidenceSpec[] = [
  { id: 'volume', label: 'Volume', kind: 'volume', expected: 1000, relTol: 0.005, required: true, help: '' },
  { id: 'hole', label: 'Hole', kind: 'length', expected: 5, absTol: 0.05, required: false, help: '' },
];

describe('percentComplete', () => {
  it('counts steps and checklist items, ignoring unknown entries', () => {
    expect(percentComplete(steps, checklist, { stepsDone: [0, 1, 7], checklistDone: ['c1', 'zz'], evidence: {} })).toBe(60);
    expect(percentComplete([], [], { stepsDone: [], checklistDone: [], evidence: {} })).toBe(0);
  });
});

describe('nextAction', () => {
  it('points at the first open step, then the first open check', () => {
    expect(nextAction(steps, checklist, { stepsDone: [0], checklistDone: [], evidence: {} })).toBe('Extrude');
    expect(nextAction(steps, checklist, { stepsDone: [0, 1, 2], checklistDone: ['c1'], evidence: {} })).toBe('Volume checked.');
    expect(nextAction(steps, checklist, { stepsDone: [0, 1, 2], checklistDone: ['c1', 'd1'], evidence: {} })).toBeNull();
  });
});

describe('completionCheck', () => {
  it('blocks completion on open deliverables and missing required evidence', () => {
    const r = completionCheck(checklist, evidence, { stepsDone: [], checklistDone: [], evidence: {} });
    expect(r.ready).toBe(false);
    expect(r.missingDeliverables).toEqual(['Volume checked.']);
    expect(r.evidenceProblems).toEqual([{ id: 'volume', label: 'Volume', message: 'Required.' }]);
    expect(r.optionalEvidenceSkipped).toBe(1);
  });

  it('reports wrong values and passes correct ones', () => {
    const wrong = completionCheck(checklist, evidence, { stepsDone: [], checklistDone: ['d1'], evidence: { volume: '1100' } });
    expect(wrong.ready).toBe(false);
    expect(wrong.evidenceProblems[0]?.id).toBe('volume');
    const right = completionCheck(checklist, evidence, { stepsDone: [], checklistDone: ['d1'], evidence: { volume: '1002', hole: '5.02' } });
    expect(right).toEqual({ ready: true, missingDeliverables: [], evidenceProblems: [], optionalEvidenceSkipped: 0 });
  });
});
