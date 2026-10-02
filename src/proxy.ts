/**
 * Optimistic sign-in redirect for the learner area.
 *
 * Only checks that a session cookie is present, so signed-out visitors land on
 * /sign-in with the page they asked for in `next`. It is not an authorization
 * check: the (app) layout, every page and every API route still validate the
 * session against the database.
 */
import { getSessionCookie } from 'better-auth/cookies';
import { NextResponse, type NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();
  const url = new URL('/sign-in', request.url);
  url.searchParams.set('next', `${request.nextUrl.pathname}${request.nextUrl.search}`);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/onboarding/:path*',
    '/learn/:path*',
    '/projects/:path*',
    '/lessons/:path*',
    '/practice/:path*',
    '/quizzes/:path*',
    '/placement/:path*',
    '/skills/:path*',
    '/history/:path*',
    '/portfolio/:path*',
    '/saved/:path*',
    '/notes/:path*',
    '/search/:path*',
    '/settings/:path*',
    '/report/:path*',
    '/admin/:path*',
  ],
};
