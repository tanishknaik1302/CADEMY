/**
 * Route handler infrastructure: consistent JSON envelopes, typed errors, input
 * validation, authentication/authorization, same-origin checks, request size limits
 * and rate limiting (every route has one: its own, or a generous default).
 *
 * Success:  { ok: true, data }
 * Failure:  { ok: false, error: { code, message, details? } }
 */
import { NextResponse } from 'next/server';
import type { ZodType } from 'zod';
import { getSessionFromHeaders, type SessionUser } from '../auth/session';
import { consumeRateLimit } from './rate-limit';
import { isAdminUser } from '../services/admin-access';
import { siteOrigins } from '../auth/origins';

export type ErrorCode =
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'invalid_input'
  | 'conflict'
  | 'rate_limited'
  | 'payload_too_large'
  | 'unavailable'
  | 'internal';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: ErrorCode,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }
}

export const Errors = {
  unauthorized: () => new ApiError(401, 'unauthorized', 'Your session has ended. Sign in to continue.'),
  forbidden: () => new ApiError(403, 'forbidden', 'You do not have access to this resource.'),
  notFound: (what = 'Resource') => new ApiError(404, 'not_found', `${what} not found.`),
  invalid: (message: string, details?: unknown) => new ApiError(400, 'invalid_input', message, details),
  conflict: (message: string) => new ApiError(409, 'conflict', message),
  rateLimited: () => new ApiError(429, 'rate_limited', 'Too many requests. Wait a moment and try again.'),
  tooLarge: () => new ApiError(413, 'payload_too_large', 'The request is too large.'),
};

/** JSON bodies are small forms and progress updates; anything bigger is refused before parsing. Uploads read their own body. */
const MAX_JSON_BYTES = 256_000;

/**
 * Limits for routes that do not set their own, per signed-in user (or per address when
 * signed out). Far above normal use; they stop scripts hammering the API.
 */
const DEFAULT_WRITE_LIMIT = { name: 'api-write', max: 120, windowSeconds: 60 };
const DEFAULT_READ_LIMIT = { name: 'api-read', max: 300, windowSeconds: 60 };

/** The caller's address as the hosting platform reports it (x-real-ip is set by the platform, not the browser). */
function clientAddress(req: Request) {
  return req.headers.get('x-real-ip')?.trim() || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anonymous';
}

const DB_UNAVAILABLE_CODES = new Set(['ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', 'ECONNRESET', '57P01', '57P03', '08000', '08001', '08003', '08006']);

function isDatabaseUnavailable(error: unknown): boolean {
  const e = error as { code?: string; cause?: { code?: string } } | null;
  return Boolean(e && (DB_UNAVAILABLE_CODES.has(e.code ?? '') || DB_UNAVAILABLE_CODES.has(e.cause?.code ?? '')));
}

export function errorResponse(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json({ ok: false, error: { code: error.code, message: error.message, details: error.details } }, { status: error.status });
  }
  if (isDatabaseUnavailable(error)) {
    console.error('[api] database unavailable', error);
    return NextResponse.json({ ok: false, error: { code: 'unavailable', message: 'The database is temporarily unavailable. Try again shortly.' } }, { status: 503 });
  }
  console.error('[api] unexpected error', error);
  return NextResponse.json({ ok: false, error: { code: 'internal', message: 'Something went wrong on our side. Your work was not lost; try again.' } }, { status: 500 });
}

function checkSameOrigin(req: Request) {
  const origin = req.headers.get('origin');
  if (!origin) return; // non-browser clients; cookies are SameSite=Lax regardless
  const allowed = new Set([new URL(req.url).origin]);
  for (const o of siteOrigins()) allowed.add(o);
  if (!allowed.has(origin)) throw new ApiError(403, 'forbidden', 'Cross-origin request rejected.');
}

type AuthMode = 'required' | 'optional' | 'admin';

interface RouteOptions<B, Q> {
  auth?: AuthMode;
  body?: ZodType<B>;
  query?: ZodType<Q>;
  /** Fixed-window rate limit per user (or IP when anonymous). */
  limit?: { name: string; max: number; windowSeconds: number };
}

interface HandlerContext<P, B, Q, U> {
  req: Request;
  user: U;
  params: P;
  body: B;
  query: Q;
}

type UserFor<A extends AuthMode | undefined> = A extends 'optional' ? SessionUser | null : SessionUser;

function formatIssues(issues: { path: PropertyKey[]; message: string }[]) {
  return issues.map((i) => ({ path: i.path.map(String).join('.'), message: i.message }));
}

export function route<P extends Record<string, string> = Record<string, string>, B = undefined, Q = undefined, A extends AuthMode | undefined = 'required'>(
  options: RouteOptions<B, Q> & { auth?: A },
  handler: (ctx: HandlerContext<P, B, Q, UserFor<A>>) => Promise<unknown> | unknown,
) {
  return async (req: Request, context: { params: Promise<P> }): Promise<Response> => {
    try {
      const method = req.method.toUpperCase();
      if (method !== 'GET' && method !== 'HEAD') checkSameOrigin(req);

      const mode: AuthMode = options.auth ?? 'required';
      const user = await getSessionFromHeaders(req.headers);
      if (!user && mode !== 'optional') throw Errors.unauthorized();
      if (mode === 'admin' && !(user && (await isAdminUser(user)))) throw Errors.forbidden();

      const limit = options.limit ?? (method === 'GET' || method === 'HEAD' ? DEFAULT_READ_LIMIT : DEFAULT_WRITE_LIMIT);
      const who = user?.id ?? clientAddress(req);
      if (!(await consumeRateLimit(`${limit.name}:${who}`, limit.max, limit.windowSeconds))) throw Errors.rateLimited();

      let body = undefined as B;
      if (options.body) {
        if (Number(req.headers.get('content-length') ?? '0') > MAX_JSON_BYTES) throw Errors.tooLarge();
        const text = await req.text();
        if (text.length > MAX_JSON_BYTES) throw Errors.tooLarge();
        let raw: unknown;
        try {
          raw = JSON.parse(text);
        } catch {
          throw Errors.invalid('Request body must be valid JSON.');
        }
        const parsed = options.body.safeParse(raw);
        if (!parsed.success) throw Errors.invalid('Some fields are invalid.', formatIssues(parsed.error.issues));
        body = parsed.data;
      }

      let query = undefined as Q;
      if (options.query) {
        const params = Object.fromEntries(new URL(req.url).searchParams.entries());
        const parsed = options.query.safeParse(params);
        if (!parsed.success) throw Errors.invalid('Some query parameters are invalid.', formatIssues(parsed.error.issues));
        query = parsed.data;
      }

      const params = (await context.params) ?? ({} as P);
      const result = await handler({ req, user: user as UserFor<A>, params, body, query });
      if (result instanceof Response) return result;
      return NextResponse.json({ ok: true, data: result ?? null });
    } catch (error) {
      return errorResponse(error);
    }
  };
}
