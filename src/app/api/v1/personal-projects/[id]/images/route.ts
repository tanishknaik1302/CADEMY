import { Errors, route } from '@/server/api/http';
import { addImage, MAX_IMAGE_BYTES } from '@/server/services/portfolio';

export const dynamic = 'force-dynamic';

/** Multipart upload: field "file" (PNG/JPEG/WebP ≤ 1.5 MB) and optional "caption". */
export const POST = route<{ id: string }>({ limit: { name: 'upload', max: 30, windowSeconds: 3600 } }, async ({ req, user, params }) => {
  const length = Number(req.headers.get('content-length') ?? '0');
  if (length > MAX_IMAGE_BYTES + 64_000) throw Errors.invalid('Images must be under 1.5 MB.');
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw Errors.invalid('Upload must be multipart form data.');
  }
  const file = form.get('file');
  if (!(file instanceof File)) throw Errors.invalid('Attach an image file.');
  if (file.size > MAX_IMAGE_BYTES) throw Errors.invalid('Images must be under 1.5 MB.');
  const caption = String(form.get('caption') ?? '').trim();
  const bytes = new Uint8Array(await file.arrayBuffer());
  return addImage(user.id, params.id, { bytes, caption });
});
