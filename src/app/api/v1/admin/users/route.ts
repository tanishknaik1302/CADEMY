import { z } from 'zod';
import { route } from '@/server/api/http';
import { accountsCsv, listAccounts } from '@/server/services/accounts';

export const dynamic = 'force-dynamic';

const query = z.object({ format: z.enum(['json', 'csv']).optional() });

/** Accounts and their sign-in history. Administrators only. ?format=csv downloads a spreadsheet. */
export const GET = route<Record<string, string>, undefined, z.infer<typeof query>, 'admin'>({ auth: 'admin', query }, async ({ query }) => {
  const rows = await listAccounts();
  if (query.format !== 'csv') return rows;
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(accountsCsv(rows), {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="accounts-${stamp}.csv"`,
      'cache-control': 'no-store',
    },
  });
});
