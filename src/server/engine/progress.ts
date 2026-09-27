/** Project progress rules (pure): percent complete, next action, completion requirements. */
import type { ChecklistItemSpec, EvidenceSpec, StepSpec } from '@/curriculum/types';
import { checkEvidence } from '@/lib/evidence';

export interface ProgressSnapshot {
  stepsDone: number[];
  checklistDone: string[];
  evidence: Record<string, string>;
}

export function percentComplete(steps: StepSpec[], checklist: ChecklistItemSpec[], p: ProgressSnapshot): number {
  const total = steps.length + checklist.length;
  if (total === 0) return 0;
  const done = p.stepsDone.filter((i) => i >= 0 && i < steps.length).length + p.checklistDone.filter((id) => checklist.some((c) => c.id === id)).length;
  return Math.round((done / total) * 100);
}

export function nextAction(steps: StepSpec[], checklist: ChecklistItemSpec[], p: ProgressSnapshot): string | null {
  const step = steps.findIndex((_, i) => !p.stepsDone.includes(i));
  if (step >= 0) return steps[step]!.title;
  const item = checklist.find((c) => !p.checklistDone.includes(c.id));
  return item ? item.text : null;
}

export interface CompletionCheck {
  ready: boolean;
  missingDeliverables: string[];
  evidenceProblems: { id: string; label: string; message: string }[];
  optionalEvidenceSkipped: number;
}

export function completionCheck(checklist: ChecklistItemSpec[], evidence: EvidenceSpec[], p: ProgressSnapshot): CompletionCheck {
  const missingDeliverables = checklist.filter((c) => c.deliverable && !p.checklistDone.includes(c.id)).map((c) => c.text);
  const evidenceProblems: CompletionCheck['evidenceProblems'] = [];
  let optionalEvidenceSkipped = 0;
  for (const spec of evidence) {
    const raw = p.evidence[spec.id];
    if (!raw || !raw.trim()) {
      if (spec.required) evidenceProblems.push({ id: spec.id, label: spec.label, message: 'Required.' });
      else optionalEvidenceSkipped += 1;
      continue;
    }
    const result = checkEvidence(spec, raw);
    if (!result.ok) evidenceProblems.push({ id: spec.id, label: spec.label, message: result.message });
  }
  return { ready: missingDeliverables.length === 0 && evidenceProblems.length === 0, missingDeliverables, evidenceProblems, optionalEvidenceSkipped };
}
