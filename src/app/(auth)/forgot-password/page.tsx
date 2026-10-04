import type { Metadata } from 'next';
import Link from 'next/link';
import { authFeatures } from '@/server/auth/auth';
import { ForgotForm } from './ForgotForm';

export const metadata: Metadata = { title: 'Forgot password' };
export const dynamic = 'force-dynamic';

export default function ForgotPasswordPage() {
  if (!authFeatures.passwordReset()) {
    return (
      <div className="stack">
        <h1>Password reset is unavailable</h1>
        <p className="muted">This deployment has no email provider configured, so reset codes cannot be sent. Contact the site administrator.</p>
        <Link href="/sign-in">Back to sign in</Link>
      </div>
    );
  }
  return <ForgotForm devMode={!authFeatures.emailConfigured()} />;
}
