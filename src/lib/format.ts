export const INDEPENDENCE_LABEL: Record<string, string> = {
  tutorial: 'Tutorial',
  guided: 'Guided',
  partial: 'Partly guided',
  independent: 'Independent',
  challenge: 'Engineering challenge',
  capstone: 'Capstone',
};

export const INDEPENDENCE_HELP: Record<string, string> = {
  tutorial: 'Every click explained.',
  guided: 'Feature-level instructions.',
  partial: 'Milestones only; you plan the features.',
  independent: 'Requirements and hints, no steps.',
  challenge: 'Engineering requirements; you decide the approach.',
  capstone: 'Deliverables are evaluated; no tutorial.',
};

export const TYPE_LABEL: Record<string, string> = {
  part: 'Part',
  assembly: 'Assembly',
  sheet_metal: 'Sheet metal',
  surface: 'Surface',
  drawing: 'Drawing',
  debugging: 'Debugging',
  design_intent: 'Design intent',
  capstone: 'Capstone',
};

export function formatMinutes(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function timeAgo(iso: string | Date, now = new Date()): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  const s = Math.max(0, Math.round((now.getTime() - d.getTime()) / 1000));
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const days = Math.round(h / 24);
  if (days < 30) return `${days} d ago`;
  return d.toISOString().slice(0, 10);
}

export function formatDate(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  return d.toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: 'numeric' });
}

export const ACTIVITY_LABEL: Record<string, string> = {
  lesson_started: 'Opened lesson',
  lesson_completed: 'Finished lesson',
  project_started: 'Started',
  project_restarted: 'Restarted',
  project_completed: 'Completed',
  hint_revealed: 'Used a hint on',
  solution_viewed: 'Viewed the solution for',
  quiz_completed: 'Took quiz',
  assessment_completed: 'Took assessment',
  achievement_earned: 'Earned',
  personal_project_created: 'Logged personal project',
  signed_in: 'Signed in',
  terms_accepted: 'Accepted the terms and privacy policy',
};
