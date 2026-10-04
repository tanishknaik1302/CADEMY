'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { IconClose, IconExternal, IconTrash, IconUpload } from '@/components/icons';
import { Alert, Button, ButtonLink, Field, Panel } from '@/components/ui';
import { api, errorMessage } from '@/lib/api-client';
import { isOnshapeDocumentUrl } from '@/lib/onshape-url';
import { SECTION_LABEL, STATUS_LABEL } from './labels';
import { PointList } from '@/components/PointList';
import s from './portfolio.module.css';

export interface PortfolioEntry {
  id: string;
  name: string;
  description: string;
  onshapeUrl: string | null;
  notes: string;
  status: string;
  section: string;
  skills: string[];
  images: { id: string; mediaId: string; caption: string }[];
}

interface SkillOption {
  slug: string;
  name: string;
  category: string;
}

const MAX_IMAGE_BYTES = 1_500_000;
const MAX_IMAGES = 6;

export function PortfolioEditor({ entry, skills }: { entry: PortfolioEntry | null; skills: SkillOption[] }) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: entry?.name ?? '',
    description: entry?.description ?? '',
    onshapeUrl: entry?.onshapeUrl ?? '',
    notes: entry?.notes ?? '',
    status: entry?.status ?? 'active',
    section: entry?.section ?? 'personal',
    skills: entry?.skills ?? [],
  });
  const [images, setImages] = useState(entry?.images ?? []);
  const [pickSkill, setPickSkill] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [caption, setCaption] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const urlInvalid = form.onshapeUrl.trim() !== '' && !isOnshapeDocumentUrl(form.onshapeUrl.trim());
  const skillName = new Map(skills.map((x) => [x.slug, x.name]));
  const categories = [...new Set(skills.map((x) => x.category))];

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm({ ...form, [key]: value });
    setSaved(false);
  };

  async function save(e: FormEvent) {
    e.preventDefault();
    if (urlInvalid) return;
    setBusy('save');
    setError(null);
    const payload = { ...form, onshapeUrl: form.onshapeUrl.trim() || null };
    try {
      if (entry) {
        await api(`/api/v1/personal-projects/${entry.id}`, { method: 'PATCH', json: payload });
        setSaved(true);
        router.refresh();
      } else {
        const created = await api<PortfolioEntry>('/api/v1/personal-projects', { method: 'POST', json: payload });
        router.push(`/portfolio/${created.id}`);
        router.refresh();
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function upload() {
    const file = fileRef.current?.files?.[0];
    if (!entry || !file) return;
    setError(null);
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Images must be under 1.5 MB. Crop or export the screenshot at a smaller size.');
      return;
    }
    setBusy('upload');
    const body = new FormData();
    body.set('file', file);
    body.set('caption', caption);
    try {
      const updated = await api<PortfolioEntry>(`/api/v1/personal-projects/${entry.id}/images`, { method: 'POST', body });
      setImages(updated.images);
      setCaption('');
      if (fileRef.current) fileRef.current.value = '';
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function removeImage(imageId: string) {
    if (!entry) return;
    setBusy(`img-${imageId}`);
    setError(null);
    try {
      const updated = await api<PortfolioEntry>(`/api/v1/personal-projects/${entry.id}/images/${imageId}`, { method: 'DELETE' });
      setImages(updated.images);
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    if (!entry) return;
    setBusy('delete');
    setError(null);
    try {
      await api(`/api/v1/personal-projects/${entry.id}`, { method: 'DELETE' });
      router.push('/portfolio');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(null);
    }
  }

  return (
    <div className={s.editor}>
      <form className={s.form} onSubmit={save} noValidate>
        {error ? <Alert>{error}</Alert> : null}
        {saved ? <Alert tone="ok">Saved.</Alert> : null}
        <Field label="Name" htmlFor="pp-name">
          <input id="pp-name" type="text" required maxLength={120} value={form.name} onChange={(e) => set('name', e.target.value)} />
        </Field>
        <Field label="What is it?" htmlFor="pp-desc" hint="The problem it solves, the constraints you designed to, what makes it interesting.">
          <textarea id="pp-desc" maxLength={4000} rows={4} value={form.description} onChange={(e) => set('description', e.target.value)} />
        </Field>
        <Field label="Onshape document link" htmlFor="pp-url" hint="Optional. Open the document and copy the address bar." error={urlInvalid ? 'That is not an Onshape document link (https://cad.onshape.com/documents/…).' : undefined}>
          <input id="pp-url" type="url" value={form.onshapeUrl} aria-invalid={urlInvalid || undefined} placeholder="https://cad.onshape.com/documents/…" onChange={(e) => set('onshapeUrl', e.target.value)} />
        </Field>
        <div className={s.twoCol}>
          <Field label="Status" htmlFor="pp-status">
            <select id="pp-status" value={form.status} onChange={(e) => set('status', e.target.value)}>
              {Object.entries(STATUS_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Portfolio section" htmlFor="pp-section">
            <select id="pp-section" value={form.section} onChange={(e) => set('section', e.target.value)}>
              {Object.entries(SECTION_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className={s.skillPicker}>
          <label htmlFor="pp-skill" style={{ fontWeight: 600, fontSize: 14 }}>
            Skills used
          </label>
          <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
            <select id="pp-skill" value={pickSkill} onChange={(e) => setPickSkill(e.target.value)}>
              <option value="">Choose a skill…</option>
              {categories.map((cat) => (
                <optgroup key={cat} label={cat}>
                  {skills
                    .filter((x) => x.category === cat && !form.skills.includes(x.slug))
                    .map((x) => (
                      <option key={x.slug} value={x.slug}>
                        {x.name}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
            <Button
              size="sm"
              disabled={!pickSkill || form.skills.length >= 30}
              onClick={() => {
                set('skills', [...form.skills, pickSkill]);
                setPickSkill('');
              }}
            >
              Add
            </Button>
          </div>
          {form.skills.length ? (
            <div className={s.chips}>
              {form.skills.map((slug) => (
                <span key={slug} className={s.chip}>
                  {skillName.get(slug) ?? slug}
                  <button
                    type="button"
                    aria-label={`Remove ${skillName.get(slug) ?? slug}`}
                    onClick={() =>
                      set(
                        'skills',
                        form.skills.filter((x) => x !== slug),
                      )
                    }
                  >
                    <IconClose size={13} />
                  </button>
                </span>
              ))}
            </div>
          ) : null}
        </div>
        <Field label="Notes" htmlFor="pp-notes" hint="Decisions, problems, what you would change. Private.">
          <textarea id="pp-notes" maxLength={20000} rows={6} value={form.notes} onChange={(e) => set('notes', e.target.value)} />
        </Field>
        <div className="row">
          <Button type="submit" variant="primary" busy={busy === 'save'} disabled={!form.name.trim() || urlInvalid}>
            {entry ? 'Save changes' : 'Create entry'}
          </Button>
          <ButtonLink href="/portfolio" variant="ghost">
            {entry ? 'Back to portfolio' : 'Cancel'}
          </ButtonLink>
        </div>
      </form>

      <aside className="stack" style={{ gap: 16 }}>
        {entry ? (
          <>
            <Panel title="Screenshots" meta={`${images.length}/${MAX_IMAGES}`}>
              <div className="stack" style={{ gap: 12 }}>
                {images.length ? (
                  <ul className={s.images}>
                    {images.map((img) => (
                      <li key={img.id}>
                        <figure style={{ margin: 0 }}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={`/api/v1/media/${img.mediaId}`} alt={img.caption || form.name} />
                          {img.caption ? <figcaption>{img.caption}</figcaption> : null}
                        </figure>
                        <button type="button" className={s.imageRemove} aria-label="Remove image" onClick={() => removeImage(img.id)} disabled={busy === `img-${img.id}`}>
                          <IconTrash size={14} />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="faint" style={{ fontSize: 14 }}>
                    No screenshots yet.
                  </p>
                )}
                {images.length < MAX_IMAGES ? (
                  <div className={s.upload}>
                    <label htmlFor="pp-file" style={{ fontWeight: 600, fontSize: 14 }}>
                      Add a screenshot
                    </label>
                    <input id="pp-file" ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" />
                    <input type="text" aria-label="Caption" placeholder="Caption (optional)" maxLength={200} value={caption} onChange={(e) => setCaption(e.target.value)} />
                    <div>
                      <Button size="sm" onClick={upload} busy={busy === 'upload'}>
                        <IconUpload size={14} /> Upload
                      </Button>
                    </div>
                    <span className="faint" style={{ fontSize: 12.5 }}>
                      PNG, JPEG or WebP, up to 1.5 MB.
                    </span>
                  </div>
                ) : null}
              </div>
            </Panel>
            {entry.onshapeUrl ? (
              <ButtonLink href={entry.onshapeUrl} external>
                Open in Onshape <IconExternal size={14} />
              </ButtonLink>
            ) : null}
            <Panel title="Delete">
              {confirmDelete ? (
                <div className="stack" style={{ gap: 8 }}>
                  <PointList className="muted" style={{ fontSize: 14 }} text="This deletes the entry and its screenshots permanently. Your Onshape document is not affected." />
                  <div className="row">
                    <Button variant="danger" size="sm" onClick={remove} busy={busy === 'delete'}>
                      Delete permanently
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
                      Keep it
                    </Button>
                  </div>
                </div>
              ) : (
                <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>
                  <IconTrash size={14} /> Delete entry…
                </Button>
              )}
            </Panel>
          </>
        ) : (
          <Panel title="Screenshots">
            <p className="faint" style={{ fontSize: 14 }}>
              Create the entry first, then add up to {MAX_IMAGES} screenshots.
            </p>
          </Panel>
        )}
      </aside>
    </div>
  );
}
