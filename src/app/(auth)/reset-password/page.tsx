import type { Metadata } from 'next';
import Link from 'next/link';
import { ResetForm } from './ResetForm';

export const metadata: Metadata = { title: 'Choose a new password' };
export const dynamic = 'force-dynamic';

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token, error } = await searchParams;
  if (error || !token) {
    return (
      <div className="stack">
        <h1>This reset link is not valid</h1>
        <p className="muted">It may have expired (links last one hour) or already been used. Request a new one.</p>
        <Link href="/forgot-password">Request a new link</Link>
      </div>
    );
  }
  return <ResetForm token={token} />;
}
