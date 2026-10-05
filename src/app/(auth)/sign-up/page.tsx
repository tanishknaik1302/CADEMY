import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { authFeatures } from '@/server/auth/auth';
import { getCurrentUser } from '@/server/auth/session';
import { SignUpForm } from './SignUpForm';

export const metadata: Metadata = { title: 'Create account' };
export const dynamic = 'force-dynamic';

export default async function SignUpPage() {
  if (await getCurrentUser()) redirect('/dashboard');
  // Without an email provider nobody can receive a reset code, so warn before the account exists
  return <SignUpForm noPasswordReset={!authFeatures.emailConfigured()} />;
}
