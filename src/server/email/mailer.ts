/**
 * Transactional email, through whichever provider is configured:
 *   - Resend (HTTP API) when RESEND_API_KEY and EMAIL_FROM are set;
 *   - otherwise SMTP when SMTP_USER and SMTP_PASS are set. Defaults to Gmail
 *     (smtp.gmail.com:465), where SMTP_PASS is a Google "App password", not the
 *     account password. SMTP_HOST / SMTP_PORT select another server.
 * In development without a provider, messages are printed to the server console so
 * password resets can still be tested locally. In production without a provider,
 * email-dependent features (password reset) are disabled in the UI.
 */
import nodemailer from 'nodemailer';

export type EmailProvider = 'resend' | 'smtp';

export function emailProvider(env: NodeJS.ProcessEnv = process.env): EmailProvider | null {
  if (env.RESEND_API_KEY && env.EMAIL_FROM) return 'resend';
  if (env.SMTP_USER && env.SMTP_PASS) return 'smtp';
  return null;
}

export function isEmailConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return emailProvider(env) !== null;
}

export function isPasswordResetAvailable(env: NodeJS.ProcessEnv = process.env): boolean {
  return isEmailConfigured(env) || env.NODE_ENV !== 'production';
}

/** SMTP settings from the environment; Gmail unless SMTP_HOST says otherwise. */
export function smtpSettings(env: NodeJS.ProcessEnv = process.env) {
  const host = env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const port = Number(env.SMTP_PORT || 465);
  const user = env.SMTP_USER?.trim() ?? '';
  // Google shows App passwords in groups of four; the spaces are not part of the password
  const pass = (env.SMTP_PASS ?? '').replace(/\s+/g, '');
  // Gmail sends as the signed-in account, so the default sender is that address
  const from = env.EMAIL_FROM?.trim() || `CADEMY <${user}>`;
  return { host, port, secure: port === 465, user, pass, from };
}

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export async function sendEmail(message: EmailMessage): Promise<void> {
  const provider = emailProvider();
  if (!provider) {
    if (process.env.NODE_ENV !== 'production') {
      console.info(`\n[email:development] To: ${message.to}\nSubject: ${message.subject}\n\n${message.text}\n`);
      return;
    }
    throw new Error('Email delivery is not configured (RESEND_API_KEY + EMAIL_FROM, or SMTP_USER + SMTP_PASS).');
  }
  if (provider === 'smtp') {
    const s = smtpSettings();
    const transport = nodemailer.createTransport({ host: s.host, port: s.port, secure: s.secure, auth: { user: s.user, pass: s.pass } });
    try {
      await transport.sendMail({ from: s.from, to: message.to, subject: message.subject, text: message.text, html: message.html });
    } catch (error) {
      // the server's reply can quote the address it rejected; keep the log to the reason
      const code = (error as { responseCode?: number; code?: string }).responseCode ?? (error as { code?: string }).code ?? 'unknown';
      throw new Error(`Email server rejected the message (${code}).`);
    } finally {
      transport.close();
    }
    return;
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

export async function sendPasswordResetCode(to: string, code: string): Promise<void> {
  await sendEmail({
    to,
    subject: `${code} is your CADEMY password reset code`,
    text: `Someone asked to reset the password for this account.\n\nYour code: ${code}\n\nEnter it on the reset page within 10 minutes. Never share this code: CADEMY will never ask you for it.\n\nIf this wasn't you, ignore this email and your password stays the same.`,
  });
}
