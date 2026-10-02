/**
 * Authentication (Better Auth): email + password, database-backed sessions,
 * scrypt password hashing, rate limiting, password reset and account deletion.
 * The instance is created lazily so importing this module never opens the database.
 */
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { getDb } from '../db/client';
import { account, rateLimit, session, user, verification } from '../db/schema';
import { isEmailConfigured, isPasswordResetAvailable, sendPasswordResetEmail } from '../email/mailer';
import { logActivity } from '../services/activity';

function createAuth() {
  const production = process.env.NODE_ENV === 'production';
  const baseURL = process.env.BETTER_AUTH_URL;
  return betterAuth({
    appName: 'Onshape CAD Academy',
    baseURL,
    secret: process.env.BETTER_AUTH_SECRET,
    trustedOrigins: baseURL ? [baseURL] : undefined,
    database: drizzleAdapter(getDb(), {
      provider: 'pg',
      schema: { user, session, account, verification, rateLimit },
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      autoSignIn: true,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 60 * 60,
      sendResetPassword: isPasswordResetAvailable()
        ? async ({ user: u, url }) => {
            await sendPasswordResetEmail(u.email, url);
          }
        : undefined,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
    },
    user: {
      deleteUser: { enabled: true },
    },
    rateLimit: {
      enabled: production || process.env.AUTH_RATE_LIMIT === 'true',
      storage: 'database',
      window: 60,
      max: 100,
      customRules: {
        '/sign-in/email': { window: 60, max: 10 },
        '/sign-up/email': { window: 60 * 60, max: 10 },
        '/request-password-reset': { window: 60 * 60, max: 5 },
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
