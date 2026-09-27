'use client';

import { useState } from 'react';
import { Button } from '@/components/ui';
import { api, errorMessage } from '@/lib/api-client';
import { PublishToggle } from '../PublishToggle';
import s from '../admin.module.css';

export function SkillRow({ skill }: { skill: { slug: string; name: string; summary: string; tier: number; category: string; published: boolean } }) {
  const [v, setV] = useState({ name: skill.name, summary: skill.summary, tier: skill.tier });
  const [saved, setSaved] = useState(v);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const dirty = v.name !== saved.name || v.summary !== saved.summary || v.tier !== saved.tier;

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      await api(`/api/v1/admin/skills/${skill.slug}`, { method: 'PUT', json: v });
      setSaved(v);
      setMsg('Saved');
    } catch (e) {
      setMsg(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={s.listRow}>
      <div className={s.listFields}>
        <div className="row" style={{ flexWrap: 'nowrap' }}>
          <span className="mono faint" style={{ fontSize: 12, minWidth: 150 }}>
            {skill.category}/{skill.slug}
          </span>
          <input type="text" aria-label={`Name of ${skill.slug}`} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
          <select aria-label={`Tier of ${skill.slug}`} value={v.tier} onChange={(e) => setV({ ...v, tier: Number(e.target.value) })} style={{ width: 90 }}>
            {[1, 2, 3, 4, 5].map((t) => (
              <option key={t} value={t}>
                tier {t}
              </option>
            ))}
          </select>
        </div>
        <textarea aria-label={`Summary of ${skill.slug}`} rows={2} value={v.summary} onChange={(e) => setV({ ...v, summary: e.target.value })} style={{ minHeight: 0 }} />
      </div>
      <div className="stack" style={{ gap: 6, alignItems: 'flex-end' }}>
        <PublishToggle kind="skill" slug={skill.slug} published={skill.published} />
        <Button size="sm" onClick={save} busy={busy} disabled={!dirty}>
          Save
        </Button>
        {msg ? (
          <span style={{ fontSize: 12 }} className="faint" role="status">
            {msg}
          </span>
        ) : null}
      </div>
    </div>
  );
}
