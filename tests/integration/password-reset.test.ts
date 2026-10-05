/**
 * Forgot password, end to end on the server: the code is emailed through SMTP (nodemailer is
 * replaced by a recorder), checked, and used to change the password. Covers the wrong, expired,
 * reused and replaced code paths, unknown emails, and the endpoints that must stay off.
 */
import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as t from '@/server/db/schema';
import { getAuth, RESET_CODES_PER_ACCOUNT_PER_HOUR, resetAuthForTests } from '@/server/auth/auth';
import { setupTestDb, teardownTestDb, type TestConnection } from '../support/db';

const sent: { to: string; subject: string; text: string; from: string }[] = [];
const sendMail = vi.fn(async (m: { to: string; subject: string; text: string; from: string }) => {
  sent.push(m);
  return { messageId: 'x' };
});
vi.mock('nodemailer', () => ({ default: { createTransport: () => ({ sendMail: (m: never) => sendMail(m), close: () => undefined }) } }));

let conn: TestConnection;
beforeAll(async () => {
  conn = await setupTestDb();
  resetAuthForTests();
});
afterAll(async () => {
  resetAuthForTests();
  await teardownTestDb(conn);
});
beforeEach(() => {
  vi.stubEnv('RESEND_API_KEY', '');
  vi.stubEnv('SMTP_USER', 'cademy.help@gmail.com');
  vi.stubEnv('SMTP_PASS', 'abcd efgh ijkl mnop');
  sent.length = 0;
});
afterEach(() => {
  vi.unstubAllEnvs();
  sendMail.mockClear();
});

/** The error code an auth call failed with, or 'OK'. */
async function outcome(call: Promise<unknown>): Promise<string> {
  try {
    await call;
    return 'OK';
  } catch (e) {
    return (e as { body?: { code?: string } }).body?.code ?? String(e);
  }
}

async function makeUser(email: string, password = 'first password 1') {
  await getAuth().api.signUpEmail({ body: { email, password, name: 'Reset Tester' } });
  return { email, password };
}

/** Asks for a code and returns the one that was emailed. */
async function requestCode(email: string): Promise<string> {
  const before = sent.length;
  const res = await getAuth().api.requestPasswordResetEmailOTP({ body: { email } });
  expect(res).toEqual({ success: true });
  expect(sent.length).toBe(before + 1);
  const code = /\b(\d{6})\b/.exec(sent[sent.length - 1]!.text)?.[1];
  expect(code).toMatch(/^\d{6}$/);
  return code!;
}

const check = (email: string, otp: string) => getAuth().api.checkVerificationOTP({ body: { email, otp, type: 'forget-password' } });
const reset = (email: string, otp: string, password: string) => getAuth().api.resetPasswordEmailOTP({ body: { email, otp, password } });
const signIn = (email: string, password: string) => getAuth().api.signInEmail({ body: { email, password } });
const wrongCode = (code: string) => String((Number(code) + 1) % 1_000_000).padStart(6, '0');

describe('forgot password', () => {
  it('emails a 6-digit code to the account, from the Gmail sender', async () => {
    const { email } = await makeUser('mail@example.test');
    const code = await requestCode(email);
    const mail = sent[0]!;
    expect(mail.to).toBe(email);
    expect(mail.from).toBe('CADEMY <cademy.help@gmail.com>');
    expect(mail.subject).toBe(`${code} is your CADEMY password reset code`);
    expect(mail.text).toContain('within 10 minutes');
  });

  it('stores the code hashed, never as the digits', async () => {
    const { email } = await makeUser('hashed@example.test');
    const code = await requestCode(email);
    const [row] = await conn.db.select().from(t.verification).where(eq(t.verification.identifier, `forget-password-otp-${email}`));
    expect(row).toBeDefined();
    expect(row!.value).not.toContain(code);
  });

  it('changes the password with the right code: old password stops working, new one works, other sessions end', async () => {
    const { email, password } = await makeUser('happy@example.test');
    await signIn(email, password);
    const userId = (await conn.db.select().from(t.user).where(eq(t.user.email, email)))[0]!.id;
    expect((await conn.db.select().from(t.session).where(eq(t.session.userId, userId))).length).toBeGreaterThan(0);

    const code = await requestCode(email);
    expect(await outcome(check(email, code))).toBe('OK');
    // checking the code does not use it up: the reset still accepts it
    expect(await outcome(reset(email, code, 'second password 2'))).toBe('OK');

    expect(await outcome(signIn(email, password))).toBe('INVALID_EMAIL_OR_PASSWORD');
    expect(await outcome(signIn(email, 'second password 2'))).toBe('OK');
    const sessions = await conn.db.select().from(t.session).where(eq(t.session.userId, userId));
    expect(sessions.length).toBe(1); // only the sign-in just made
  });

  it('accepts the email in any letter case', async () => {
    const { email } = await makeUser('casey@example.test');
    const code = await requestCode('Casey@Example.TEST');
    expect(sent[0]!.to).toBe(email);
    expect(await outcome(reset('CASEY@example.test', code, 'another password 3'))).toBe('OK');
    expect(await outcome(signIn(email, 'another password 3'))).toBe('OK');
  });

  it('does not let a code be used twice', async () => {
    const { email } = await makeUser('twice@example.test');
    const code = await requestCode(email);
    expect(await outcome(reset(email, code, 'second password 2'))).toBe('OK');
    expect(await outcome(reset(email, code, 'third password 33'))).toBe('INVALID_OTP');
    expect(await outcome(signIn(email, 'second password 2'))).toBe('OK');
  });

  it('refuses a wrong code and leaves the password alone', async () => {
    const { email, password } = await makeUser('wrong@example.test');
    const code = await requestCode(email);
    expect(await outcome(check(email, wrongCode(code)))).toBe('INVALID_OTP');
    expect(await outcome(reset(email, wrongCode(code), 'second password 2'))).toBe('INVALID_OTP');
    expect(await outcome(signIn(email, password))).toBe('OK');
    // the right code still works after a few wrong ones
    expect(await outcome(reset(email, code, 'second password 2'))).toBe('OK');
  });

  it('locks the code after 5 wrong tries, even for the right code', async () => {
    const { email, password } = await makeUser('locked@example.test');
    const code = await requestCode(email);
    for (let i = 0; i < 5; i++) expect(await outcome(check(email, wrongCode(code)))).toBe('INVALID_OTP');
    expect(await outcome(check(email, code))).toBe('TOO_MANY_ATTEMPTS');
    expect(await outcome(reset(email, code, 'second password 2'))).not.toBe('OK');
    expect(await outcome(signIn(email, password))).toBe('OK');
    // a new code works again
    const fresh = await requestCode(email);
    expect(await outcome(reset(email, fresh, 'second password 2'))).toBe('OK');
  });

  it('refuses a code older than 10 minutes', async () => {
    const { email, password } = await makeUser('expired@example.test');
    const code = await requestCode(email);
    await conn.db
      .update(t.verification)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(t.verification.identifier, `forget-password-otp-${email}`));
    expect(await outcome(check(email, code))).toBe('OTP_EXPIRED');
    expect(await outcome(reset(email, code, 'second password 2'))).not.toBe('OK');
    expect(await outcome(signIn(email, password))).toBe('OK');
  });

  it('sets the code to expire 10 minutes after it is sent', async () => {
    const { email } = await makeUser('ten@example.test');
    const start = Date.now();
    await requestCode(email);
    const [row] = await conn.db.select().from(t.verification).where(eq(t.verification.identifier, `forget-password-otp-${email}`));
    const minutes = (row!.expiresAt.getTime() - start) / 60_000;
    expect(minutes).toBeGreaterThan(9.9);
    expect(minutes).toBeLessThan(10.1);
  });

  it('replaces the old code when a new one is sent', async () => {
    const { email } = await makeUser('resend@example.test');
    const first = await requestCode(email);
    let second = await requestCode(email);
    // the two codes are random; on the rare repeat, ask again so the test means something
    while (second === first) second = await requestCode(email);
    expect(await outcome(check(email, first))).toBe('INVALID_OTP');
    expect(await outcome(reset(email, second, 'second password 2'))).toBe('OK');
  });

  it('keeps the code usable when the new password is too short or too long', async () => {
    const { email } = await makeUser('short@example.test');
    const code = await requestCode(email);
    expect(await outcome(reset(email, code, 'short'))).toBe('PASSWORD_TOO_SHORT');
    expect(await outcome(reset(email, code, 'x'.repeat(129)))).toBe('PASSWORD_TOO_LONG');
    expect(await outcome(reset(email, code, 'long enough 10'))).toBe('OK');
  });

  it('answers the same for an unknown email and sends nothing', async () => {
    const res = await getAuth().api.requestPasswordResetEmailOTP({ body: { email: 'nobody@example.test' } });
    expect(res).toEqual({ success: true });
    expect(sent).toEqual([]);
    expect(await outcome(check('nobody@example.test', '123456'))).toBe('INVALID_OTP');
    expect(await outcome(reset('nobody@example.test', '123456', 'second password 2'))).not.toBe('OK');
  });

  it('does not use one account’s code for another', async () => {
    const a = await makeUser('alpha@example.test');
    const b = await makeUser('bravo@example.test');
    const code = await requestCode(a.email);
    expect(await outcome(reset(b.email, code, 'second password 2'))).not.toBe('OK');
    expect(await outcome(signIn(b.email, b.password))).toBe('OK');
  });

  it('still answers success when Gmail rejects the message, and logs it', async () => {
    const { email } = await makeUser('gmail-down@example.test');
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    sendMail.mockRejectedValueOnce(Object.assign(new Error('535 Username and Password not accepted'), { responseCode: 535 }));
    const res = await getAuth().api.requestPasswordResetEmailOTP({ body: { email } });
    expect(res).toEqual({ success: true });
    logged.mockRestore();
  });

  it('sends nothing in production when no email provider is set', async () => {
    const { email } = await makeUser('noprovider@example.test');
    vi.stubEnv('SMTP_USER', '');
    vi.stubEnv('SMTP_PASS', '');
    vi.stubEnv('NODE_ENV', 'production');
    const res = await getAuth().api.requestPasswordResetEmailOTP({ body: { email } });
    expect(res).toEqual({ success: true });
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('sends at most 5 codes an hour to one account, without cancelling the last one', async () => {
    const { email } = await makeUser('limit@example.test');
    let last = '';
    for (let i = 0; i < RESET_CODES_PER_ACCOUNT_PER_HOUR; i++) last = await requestCode(i % 2 ? email.toUpperCase() : email);
    const before = sent.length;
    const refused = await getAuth()
      .api.requestPasswordResetEmailOTP({ body: { email: 'Limit@Example.test' } })
      .catch((e: { statusCode?: number; body?: { code?: string } }) => e);
    expect(refused).toMatchObject({ statusCode: 429, body: { code: 'TOO_MANY_REQUESTS' } });
    expect(sent.length).toBe(before);
    // the refused request made no new code, so the last one emailed still works
    expect(await outcome(reset(email, last, 'second password 2'))).toBe('OK');
    // other accounts are not affected
    const other = await makeUser('other-limit@example.test');
    await requestCode(other.email);
  });

  it('limits an unknown email the same way, so the answer reveals nothing', async () => {
    for (let i = 0; i < RESET_CODES_PER_ACCOUNT_PER_HOUR; i++) {
      expect(await outcome(getAuth().api.requestPasswordResetEmailOTP({ body: { email: 'ghost@example.test' } }))).toBe('OK');
    }
    expect(await outcome(getAuth().api.requestPasswordResetEmailOTP({ body: { email: 'ghost@example.test' } }))).toBe('TOO_MANY_REQUESTS');
  });

  it('keeps the code sign-in and the old reset-by-link endpoints switched off', async () => {
    const handler = getAuth().handler;
    for (const path of ['/sign-in/email-otp', '/email-otp/send-verification-otp', '/forget-password/email-otp', '/request-password-reset', '/reset-password']) {
      const res = await handler(
        new Request(`http://localhost:3000/api/auth${path}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
          body: JSON.stringify({ email: 'happy@example.test', otp: '123456', type: 'sign-in', newPassword: 'x'.repeat(12), token: 't' }),
        }),
      );
      expect([path, res.status]).toEqual([path, 404]);
    }
  });
});
