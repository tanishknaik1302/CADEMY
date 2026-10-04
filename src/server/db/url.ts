/**
 * Finding the database address in the environment. Hosts name it differently (the Vercel Neon
 * integration sets POSTGRES_URL and DATABASE_URL_UNPOOLED, for example), and pasted values
 * sometimes keep quotes or Neon's `psql '…'` wrapper, so each candidate is cleaned and checked.
 */

/** Pooled addresses: for the running app. */
export const POOLED_VARS = ['DATABASE_URL', 'POSTGRES_URL', 'POSTGRES_PRISMA_URL', 'NEON_DATABASE_URL'] as const;
/** Direct addresses: preferred for migrations. */
export const DIRECT_VARS = ['DATABASE_URL_UNPOOLED', 'POSTGRES_URL_NON_POOLING', 'DIRECT_URL'] as const;

/** Strips whitespace, a `psql` prefix and surrounding quotes. */
export function cleanDatabaseUrl(value: string | undefined): string {
  let v = (value ?? '').trim();
  if (/^psql\s+/i.test(v)) v = v.replace(/^psql\s+/i, '').trim();
  while (v.length > 1 && ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'")))) v = v.slice(1, -1).trim();
  return v;
}

export function isDatabaseUrl(v: string): boolean {
  return v.startsWith('postgres://') || v.startsWith('postgresql://') || v.startsWith('pglite:');
}

/** The first usable address among `names`, with the variable it came from. */
export function findDatabaseUrl(env: NodeJS.ProcessEnv, names: readonly string[]): { name: string; url: string } | null {
  for (const name of names) {
    const url = cleanDatabaseUrl(env[name]);
    if (url && isDatabaseUrl(url)) return { name, url };
  }
  return null;
}

/** What each database variable looks like, without its secret part (for error messages and build logs). */
export function describeDatabaseVars(env: NodeJS.ProcessEnv): string {
  return [...POOLED_VARS, ...DIRECT_VARS]
    .map((name) => {
      const raw = env[name];
      if (raw === undefined) return `${name}: not set`;
      const v = cleanDatabaseUrl(raw);
      if (!v) return `${name}: set but empty`;
      const scheme = v.includes('://') ? `${v.split('://')[0]}://` : `"${v.slice(0, 2)}…"`;
      return `${name}: set, starts with ${scheme}${isDatabaseUrl(v) ? '' : ' (not a postgres:// address)'}`;
    })
    .join('\n');
}
