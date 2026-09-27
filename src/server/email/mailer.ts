/**
 * Transactional email. Uses the Resend HTTP API when RESEND_API_KEY and EMAIL_FROM
 * are set. In development without a provider, messages are printed to the server
 * console so password resets can still be tested locally. In production without a
 * provider, email-dependent features (password reset) are disabled in the UI.
 */

export function isEmailConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(env.RESEND_API_KEY && env.EMAIL_FROM);
}

export function isPasswordResetAvailable(env: NodeJS.ProcessEnv = process.env): boolean {
  return isEmailConfigured(env) || env.NODE_ENV !== 'production';
}

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export async function sendEmail(message: EmailMessage): Promise<void> {
  if (!isEmailConfigured()) {
    if (process.env.NODE_ENV !== 'production') {
      console.info(`\n[email:development] To: ${message.to}\nSubject: ${message.subject}\n\n${message.text}\n`);
      return;
    }
    throw new Error('Email delivery is not configured (RESEND_API_KEY / EMAIL_FROM).');
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: message.to, subject: message.subject, text: message.text, html: message.html }),
  });
  if (!response.ok) {
    throw new Error(`Email provider rejected the message (HTTP ${response.status}).`);
  }
}

export async function sendPasswordResetEmail(to: string, url: string): Promise<void> {
  await sendEmail({
    to,
    subject: 'Reset your Onshape CAD Academy password',
    text: `Someone asked to reset the password for this account.\n\nReset it here (the link expires in one hour):\n${url}\n\nIf this wasn't you, ignore this email and your password stays the same.`,
  });
}
