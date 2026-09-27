const BASE = 'http://academy.invalid';

/**
 * The page to return to after signing in. Only same-site paths are allowed:
 * absolute URLs, protocol-relative `//host` and backslash tricks such as
 * `/\host` (which browsers treat like `//host`) fall back to the dashboard.
 */
export function safeNextPath(next: string | null | undefined, fallback = '/dashboard'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return fallback;
  try {
    const url = new URL(next, BASE);
    if (url.origin !== BASE) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
