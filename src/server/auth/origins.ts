/**
 * The addresses this site is served from, which sign-in and the API accept requests from.
 * BETTER_AUTH_URL is the main one. On Vercel the project's production address and this
 * deployment's own addresses are added automatically, so signing in keeps working when the
 * site is opened at the vercel.app address, a renamed project's address, or a deployment link
 * (otherwise sign-in fails with "Invalid origin").
 */
function toOrigin(value: string | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value.includes('://') ? value : `https://${value}`).origin;
  } catch {
    return null;
  }
}

export function siteOrigins(env: NodeJS.ProcessEnv = process.env): string[] {
  const list = [env.BETTER_AUTH_URL, env.VERCEL_PROJECT_PRODUCTION_URL, env.VERCEL_BRANCH_URL, env.VERCEL_URL].map(toOrigin).filter((o): o is string => Boolean(o));
  return [...new Set(list)];
}

/** The main address: BETTER_AUTH_URL, else the Vercel production address, else none (local). */
export function primaryOrigin(env: NodeJS.ProcessEnv = process.env): string | undefined {
  return toOrigin(env.BETTER_AUTH_URL) ?? toOrigin(env.VERCEL_PROJECT_PRODUCTION_URL) ?? undefined;
}
