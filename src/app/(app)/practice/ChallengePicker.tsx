'use client';

import Link from 'next/link';
import { useState } from 'react';
import { IconArrowRight } from '@/components/icons';
import { Alert, Button, ButtonLink, DifficultyGauge } from '@/components/ui';
import { api, errorMessage } from '@/lib/api-client';
import { formatMinutes } from '@/lib/format';
import s from './practice.module.css';

const TIERS = [
  { id: 'practice', label: 'Practice', help: 'A repeat or easier project, weighted towards skills that need work.' },
  { id: 'easy', label: 'Easy', help: 'Just below your working difficulty.' },
  { id: 'normal', label: 'Normal', help: 'At your working difficulty.' },
  { id: 'hard', label: 'Hard', help: 'One or two steps above it.' },
  { id: 'expert', label: 'Expert', help: 'Two or three steps above. Expect hints.' },
  { id: 'master', label: 'Master', help: 'A level 5 engineering assignment.' },
] as const;

type Tier = (typeof TIERS)[number]['id'];

interface Pick {
  project: { slug: string; code: string; title: string; difficulty: number; minutes: number };
  note: string;
  tier: Tier;
}

export function ChallengePicker() {
  const [tier, setTier] = useState<Tier>('normal');
  const [pick, setPick] = useState<Pick | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function roll() {
    setBusy(true);
    setError(null);
    try {
      setPick(await api<Pick>('/api/v1/recommendations/challenge', { method: 'POST', json: { tier } }));
    } catch (e) {
      setPick(null);
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack" style={{ gap: 14 }}>
      <fieldset className={s.tiers}>
        <legend className="visually-hidden">Challenge tier</legend>
        {TIERS.map((t) => (
          <label key={t.id} data-on={tier === t.id}>
            <input type="radio" name="tier" value={t.id} checked={tier === t.id} onChange={() => setTier(t.id)} />
            <span className={s.tierName}>{t.label}</span>
            <span className={s.tierHelp}>{t.help}</span>
          </label>
        ))}
      </fieldset>
      <div>
        <Button variant="primary" onClick={roll} busy={busy}>
          {pick ? 'Pick another' : 'Pick a project'}
        </Button>
      </div>
      {error ? <Alert>{error}</Alert> : null}
      {pick ? (
        <div className={s.pick} aria-live="polite">
          <div className="spread">
            <Link href={`/projects/${pick.project.slug}`} className={s.pickTitle}>
              <span className="mono faint">{pick.project.code}</span> {pick.project.title}
            </Link>
            <span className="row" style={{ gap: 10 }}>
              <DifficultyGauge value={pick.project.difficulty} />
              <span className="mono faint" style={{ fontSize: 12 }}>
                {formatMinutes(pick.project.minutes)}
              </span>
            </span>
          </div>
          <p className="muted" style={{ fontSize: 14 }}>
            {pick.note}
          </p>
          <div>
            <ButtonLink href={`/projects/${pick.project.slug}`} size="sm">
              Open project <IconArrowRight size={14} />
            </ButtonLink>
          </div>
        </div>
      ) : null}
    </div>
  );
}
