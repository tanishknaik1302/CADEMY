import { afterEach, describe, expect, it, vi } from 'vitest';

const sendMail = vi.fn(async () => ({ messageId: 'x' }));
const close = vi.fn();
const createTransport = vi.fn(() => ({ sendMail, close }));
vi.mock('nodemailer', () => ({ default: { createTransport: (...args: unknown[]) => createTransport(...(args as [])) } }));

const { emailProvider, isPasswordResetAvailable, sendPasswordResetCode, smtpSettings } = await import('./mailer');

const env = (v: Record<string, string>) => v as unknown as NodeJS.ProcessEnv;

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe('email provider', () => {
  it('prefers Resend, then SMTP, else none', () => {
    expect(emailProvider(env({ RESEND_API_KEY: 'k', EMAIL_FROM: 'a@b.c', SMTP_USER: 'u', SMTP_PASS: 'p' }))).toBe('resend');
    expect(emailProvider(env({ SMTP_USER: 'me@gmail.com', SMTP_PASS: 'abcd efgh ijkl mnop' }))).toBe('smtp');
    expect(emailProvider(env({ RESEND_API_KEY: 'k' }))).toBeNull();
    expect(emailProvider(env({}))).toBeNull();
  });

  it('offers password reset in production only with a provider', () => {
    expect(isPasswordResetAvailable(env({ NODE_ENV: 'production' }))).toBe(false);
    expect(isPasswordResetAvailable(env({ NODE_ENV: 'production', SMTP_USER: 'me@gmail.com', SMTP_PASS: 'p' }))).toBe(true);
  });

  it('defaults to Gmail and strips the spaces Google shows in App passwords', () => {
    const s = smtpSettings(env({ SMTP_USER: 'me@gmail.com', SMTP_PASS: 'abcd efgh ijkl mnop' }));
    expect(s).toMatchObject({ host: 'smtp.gmail.com', port: 465, secure: true, user: 'me@gmail.com', pass: 'abcdefghijklmnop', from: 'CADEMY <me@gmail.com>' });
    expect(smtpSettings(env({ SMTP_USER: 'u', SMTP_PASS: 'p', SMTP_HOST: 'smtp.example.test', SMTP_PORT: '587', EMAIL_FROM: 'X <x@example.test>' }))).toMatchObject({
      host: 'smtp.example.test',
      port: 587,
      secure: false,
      from: 'X <x@example.test>',
    });
  });

  it('sends the reset code through SMTP', async () => {
    vi.stubEnv('SMTP_USER', 'me@gmail.com');
    vi.stubEnv('SMTP_PASS', 'abcd efgh ijkl mnop');
    vi.stubEnv('RESEND_API_KEY', '');
    await sendPasswordResetCode('learner@example.test', '123456');
    expect(createTransport).toHaveBeenCalledWith({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: 'me@gmail.com', pass: 'abcdefghijklmnop' } });
    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({ from: 'CADEMY <me@gmail.com>', to: 'learner@example.test', subject: '123456 is your CADEMY password reset code' }));
    expect(close).toHaveBeenCalled();
  });

  it('reports a rejected message without echoing the server reply', async () => {
    vi.stubEnv('SMTP_USER', 'me@gmail.com');
    vi.stubEnv('SMTP_PASS', 'wrong');
    vi.stubEnv('RESEND_API_KEY', '');
    sendMail.mockRejectedValueOnce(Object.assign(new Error('535 5.7.8 Username and Password not accepted for me@gmail.com'), { responseCode: 535 }));
    await expect(sendPasswordResetCode('learner@example.test', '123456')).rejects.toThrow('Email server rejected the message (535).');
    expect(close).toHaveBeenCalled();
  });
});
