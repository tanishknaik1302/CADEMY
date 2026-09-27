import { route } from '@/server/api/http';
import { removeImage } from '@/server/services/portfolio';

export const dynamic = 'force-dynamic';

export const DELETE = route<{ id: string; imageId: string }>({}, async ({ user, params }) => removeImage(user.id, params.id, params.imageId));
