import { route } from '@/server/api/http';
import { addBookmark, bookmarkSchema, listBookmarks, removeBookmark } from '@/server/services/bookmarks';

export const dynamic = 'force-dynamic';

export const GET = route({}, async ({ user }) => listBookmarks(user.id));

export const POST = route<Record<string, string>, typeof bookmarkSchema._output>({ body: bookmarkSchema }, async ({ user, body }) => addBookmark(user.id, body));

export const DELETE = route<Record<string, string>, typeof bookmarkSchema._output>({ body: bookmarkSchema }, async ({ user, body }) => removeBookmark(user.id, body));
