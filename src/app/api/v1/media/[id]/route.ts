import { route } from '@/server/api/http';
import { getMedia } from '@/server/services/portfolio';

export const dynamic = 'force-dynamic';

/** Serves an uploaded image to its owner only. */
export const GET = route<{ id: string }>({}, async ({ user, params }) => {
  const media = await getMedia(user.id, params.id);
  return new Response(new Uint8Array(media.data), {
    headers: {
      'Content-Type': media.mimeType,
      'Content-Length': String(media.byteSize),
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': 'inline',
      'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
    },
  });
});
