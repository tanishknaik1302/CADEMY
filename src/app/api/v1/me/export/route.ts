import { route } from '@/server/api/http';
import { exportUserData } from '@/server/services/account';

export const dynamic = 'force-dynamic';

export const GET = route({ limit: { name: 'export', max: 10, windowSeconds: 3600 } }, async ({ user }) => {
  const data = await exportUserData(user.id);
  const date = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="cad-academy-export-${date}.json"`,
      'Cache-Control': 'no-store',
    },
  });
});
