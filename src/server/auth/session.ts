import { headers as nextHeaders } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAuth } from './auth';

export interface SessionUser {
  id: string;
  email: string;
  name: string;
}

export async function getSessionFromHeaders(h: Headers): Promise<SessionUser | null> {
  const result = await getAuth().api.getSession({ headers: h });
  if (!result) return null;
  return { id: result.user.id, email: result.user.email, name: result.user.name };
}

/** Current user for server components and server actions (null when signed out). */
export async function getCurrentUser(): Promise<SessionUser | null> {
  return getSessionFromHeaders(await nextHeaders());
}

/** Redirects to sign-in when there is no session. */
export async function requireUser(nextPath?: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(nextPath ? `/sign-in?next=${encodeURIComponent(nextPath)}` : '/sign-in');
  return user;
}
