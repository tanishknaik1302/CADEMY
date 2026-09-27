import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { safeNextPath } from '@/lib/safe-next';
import { authFeatures } from '@/server/auth/auth';
import { getCurrentUser } from '@/server/auth/session';
import { SignInForm } from './SignInForm';

export const metadata: Metadata = { title: 'Sign in' };
export const dynamic = 'force-dynamic';

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string; expired?: string; reset?: string }> }) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  if (await getCurrentUser()) redirect(next);
  return <SignInForm next={next} expired={params.expired === '1'} reset={params.reset === '1'} passwordReset={authFeatures.passwordReset()} />;
}
