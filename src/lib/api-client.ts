/** Typed fetch wrapper for the /api/v1 endpoints (browser side). */

export class ApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
    public readonly details?: unknown,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, init: Omit<RequestInit, 'body'> & { json?: unknown; body?: BodyInit } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  let response: Response;
  try {
    response = await fetch(path, {
      ...rest,
      headers: { ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: json !== undefined ? JSON.stringify(json) : init.body,
      credentials: 'same-origin',
    });
  } catch {
    throw new ApiClientError('network', 'Could not reach the server. Check your connection; nothing was saved.', 0);
  }
  let payload: { ok: boolean; data?: T; error?: { code: string; message: string; details?: unknown } } | null = null;
  try {
    payload = await response.json();
  } catch {
    // non-JSON response (e.g. a proxy error page)
  }
  if (!response.ok || !payload?.ok) {
    const error = payload?.error;
    if (response.status === 401 && typeof window !== 'undefined') {
      // A full page load (not a client transition) so no signed-in state survives the expired session.
      const signIn = new URL('/sign-in', window.location.origin);
      signIn.searchParams.set('next', window.location.pathname + window.location.search);
      signIn.searchParams.set('expired', '1');
      window.location.assign(signIn.href);
    }
    throw new ApiClientError(error?.code ?? 'internal', error?.message ?? `Request failed (HTTP ${response.status}).`, response.status, error?.details);
  }
  return payload.data as T;
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiClientError) return error.message;
  return 'Something went wrong. Try again.';
}
