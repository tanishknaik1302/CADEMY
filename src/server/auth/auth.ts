/**
 * Authentication (Better Auth): email + password, database-backed sessions,
 * scrypt password hashing, rate limiting, password reset by a 6-digit emailed code, and
 * account deletion.
 * The instance is created lazily so importing this module never opens the database.
 */
import { createHash } from 'node:crypto';
import { betterAuth } from 'better-auth';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { emailOTP } from 'better-auth/plugins/email-otp';
import { consumeRateLimit } from '../api/rate-limit';
import { getDb } from '../db/client';
import { account, rateLimit, session, user, verification } from '../db/schema';
import { isEmailConfigured, isPasswordResetAvailable, sendPasswordResetCode } from '../email/mailer';
import { logActivity } from '../services/activity';
import { primaryOrigin, siteOrigins } from './origins';

/**
 * Reset codes are limited per account as well as per network: at most this many an hour to one
 * email address, whichever network asks. Counted before a new code is made, so a refused
 * request never replaces a code that is already on its way.
 */
export const RESET_CODES_PER_ACCOUNT_PER_HOUR = 5;

/** The counter key for an email address: a hash, so the counter table holds no addresses. */
function resetCounterKey(email: string) {
  return `reset-code:${createHash('sha256').update(email.trim().toLowerCase()).digest('hex').slice(0, 32)}`;
}

function createAuth() {
  const production = process.env.NODE_ENV === 'production';
  const baseURL = primaryOrigin();
  return betterAuth({
    appName: 'CADEMY for Onshape',
    baseURL,
    secret: process.env.BETTER_AUTH_SECRET,
    // every address this deployment answers on (see origins.ts); locally, the request's own
    trustedOrigins: siteOrigins().length ? siteOrigins() : undefined,
    database: drizzleAdapter(getDb(), {
      provider: 'pg',
      schema: { user, session, account, verification, rateLimit },
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      autoSignIn: true,
      // a reset signs the account out everywhere else
      revokeSessionsOnPasswordReset: true,
    },
    plugins: [
      // Forgot password: a 6-digit code is emailed, then entered with the new password. Codes
      // last 10 minutes, are stored hashed, and allow 5 tries. Asking for a code says the same
      // thing whether or not the email has an account.
      emailOTP({
        otpLength: 6,
        expiresIn: 10 * 60,
        allowedAttempts: 5,
        storeOTP: 'hashed',
        disableSignUp: true,
        async sendVerificationOTP({ email, otp, type }) {
          if (type !== 'forget-password' || !isPasswordResetAvailable()) return;
          await sendPasswordResetCode(email, otp);
        },
      }),
    ],
    // Only the reset endpoints of the code plugin are used: signing in or verifying an email by
    // code stays off, and so do the older reset-by-link endpoints.
    disabledPaths: [
      '/sign-in/email-otp',
      '/email-otp/send-verification-otp',
      '/email-otp/verify-email',
      '/email-otp/request-email-change',
      '/email-otp/change-email',
      '/forget-password/email-otp',
      '/request-password-reset',
      '/reset-password',
    ],
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
    },
    user: {
      deleteUser: { enabled: true },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== '/email-otp/request-password-reset') return;
        const email = (ctx.body as { email?: unknown } | undefined)?.email;
        if (typeof email !== 'string' || !email.trim()) return;
        // counted for every address, with or without an account, so the answer reveals nothing
        if (!(await consumeRateLimit(resetCounterKey(email), RESET_CODES_PER_ACCOUNT_PER_HOUR, 60 * 60))) {
          throw new APIError('TOO_MANY_REQUESTS', { code: 'TOO_MANY_REQUESTS', message: 'Too many code requests for this email. Try again in an hour.' });
        }
      }),
    },
    rateLimit: {
      enabled: production || process.env.AUTH_RATE_LIMIT === 'true',
      storage: 'database',
      window: 60,
      max: 100,
      customRules: {
        '/sign-in/email': { window: 60, max: 10 },
        '/sign-up/email': { window: 60 * 60, max: 10 },
        // Per network address, and a whole school can share one: kept high. Each account is limited
        // separately (RESET_CODES_PER_ACCOUNT_PER_HOUR), and each code allows only 5 tries.
        '/email-otp/request-password-reset': { window: 60 * 60, max: 60 },
        '/email-otp/check-verification-otp': { window: 10 * 60, max: 100 },
        '/email-otp/reset-password': { window: 10 * 60, max: 100 },
        '/delete-user': { window: 60 * 60, max: 5 },
      },
    },
    advanced: {
      useSecureCookies: production,
    },
    databaseHooks: {
      session: {
        create: {
          // Data minimisation: nothing uses a session's IP address or browser string, so neither is stored.
          before: async (s) => ({ data: { ...s, ipAddress: null, userAgent: null } }),
          // Every new session is a sign-in (including the automatic one after sign-up).
          // Recorded for the administrator's accounts page; a failure must never block signing in.
          after: async (s) => {
            try {
              await logActivity(s.userId, 'signed_in');
            } catch (error) {
              console.error('[auth] could not record sign-in', error);
            }
          },
        },
      },
    },
    telemetry: { enabled: false },
  });
}

type Auth = ReturnType<typeof createAuth>;

const globalForAuth = globalThis as unknown as { __academyAuth?: Auth };

export function getAuth(): Auth {
  if (!globalForAuth.__academyAuth) globalForAuth.__academyAuth = createAuth();
  return globalForAuth.__academyAuth;
}

/** Tests replace the database between runs; they must also drop the cached auth instance. */
export function resetAuthForTests() {
  globalForAuth.__academyAuth = undefined;
}

export const authFeatures = {
  passwordReset: () => isPasswordResetAvailable(),
  emailConfigured: () => isEmailConfigured(),
};
