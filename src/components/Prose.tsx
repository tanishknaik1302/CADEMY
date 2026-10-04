/**
 * Renders curriculum prose safely (no HTML injection). Supported markup:
 *   **bold**   [[Shift+E]] (keys)   {{dim:key}} (dimension, unit-converted)   {{skill:slug}} (skill link)
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { DimensionSpec } from '@/curriculum/types';
import { splitSentences } from '@/lib/points';
import { formatDimension, type UnitSystem } from '@/lib/units';
import s from './prose.module.css';

const TOKEN = /(\*\*[^*]+\*\*|\[\[[^\]]+\]\]|\{\{dim:[A-Za-z0-9_]+\}\}|\{\{skill:[a-z0-9-]+\}\})/g;

export interface ProseContext {
  dims?: DimensionSpec[];
  units?: UnitSystem;
  skillNames?: Record<string, string>;
}

function keys(combo: string): ReactNode {
  const parts = combo.split(/\+(?!$)/);
  return (
    <span className={s.keys}>
      {parts.map((p, i) => (
        <span key={i}>
          {i > 0 ? <span className={s.plus}>+</span> : null}
          <kbd>{p}</kbd>
        </span>
      ))}
    </span>
  );
}

export function renderProse(text: string, ctx: ProseContext = {}, keyPrefix = 'p'): ReactNode[] {
  const dims = new Map((ctx.dims ?? []).map((d) => [d.key, d]));
  const units = ctx.units ?? 'metric';
  const out: ReactNode[] = [];
  const parts = text.split(TOKEN);
  parts.forEach((part, i) => {
    if (!part) return;
    const key = `${keyPrefix}-${i}`;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      out.push(<strong key={key}>{renderProse(part.slice(2, -2), ctx, key)}</strong>);
    } else if (part.startsWith('[[') && part.endsWith(']]')) {
      out.push(<span key={key}>{keys(part.slice(2, -2))}</span>);
    } else if (part.startsWith('{{dim:')) {
      const d = dims.get(part.slice(6, -2));
      out.push(
        <span key={key} className={s.dim}>
          {d ? formatDimension(d.value, d.kind, units) : part}
        </span>,
      );
    } else if (part.startsWith('{{skill:')) {
      const slug = part.slice(8, -2);
      out.push(
        <Link key={key} href={`/skills/${slug}`} className={s.skill}>
          {ctx.skillNames?.[slug] ?? slug.replace(/-/g, ' ')}
        </Link>,
      );
    } else {
      out.push(part);
    }
  });
  return out;
}

export function Prose({ text, as: Tag = 'span', className, ...ctx }: ProseContext & { text: string; as?: 'span' | 'p' | 'div'; className?: string }) {
  return <Tag className={className}>{renderProse(text, ctx)}</Tag>;
}

/**
 * Prose shown in point form: one bullet per sentence. A single sentence stays a plain
 * paragraph, since one bullet on its own reads oddly.
 */
export function Points({ text, className, ...ctx }: ProseContext & { text: string; className?: string }) {
  const sentences = splitSentences(text);
  if (sentences.length <= 1) return <p className={className}>{renderProse(text, ctx)}</p>;
  return (
    <ul className={['points', className].filter(Boolean).join(' ')}>
      {sentences.map((sentence, i) => (
        <li key={i}>{renderProse(sentence, ctx, `pt${i}`)}</li>
      ))}
    </ul>
  );
}

export { proseToText } from '@/lib/prose-text';
