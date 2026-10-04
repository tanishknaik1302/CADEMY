import { describe, expect, it } from 'vitest';
import { primaryOrigin, siteOrigins } from './origins';

describe('site origins', () => {
  it('uses BETTER_AUTH_URL and the Vercel addresses, without duplicates', () => {
    const env = {
      BETTER_AUTH_URL: 'https://cademy.example/',
      VERCEL_PROJECT_PRODUCTION_URL: 'cademy.vercel.app',
      VERCEL_BRANCH_URL: 'cademy-git-main-me.vercel.app',
      VERCEL_URL: 'cademy-a1b2c3-me.vercel.app',
    } as unknown as NodeJS.ProcessEnv;
    expect(siteOrigins(env)).toEqual(['https://cademy.example', 'https://cademy.vercel.app', 'https://cademy-git-main-me.vercel.app', 'https://cademy-a1b2c3-me.vercel.app']);
    expect(primaryOrigin(env)).toBe('https://cademy.example');
  });

  it('falls back to the Vercel production address, and to nothing locally', () => {
    expect(primaryOrigin({ VERCEL_PROJECT_PRODUCTION_URL: 'cademy.vercel.app' } as unknown as NodeJS.ProcessEnv)).toBe('https://cademy.vercel.app');
    expect(siteOrigins({} as NodeJS.ProcessEnv)).toEqual([]);
    expect(primaryOrigin({} as NodeJS.ProcessEnv)).toBeUndefined();
  });

  it('ignores values that are not addresses', () => {
    expect(siteOrigins({ BETTER_AUTH_URL: 'not a url' } as unknown as NodeJS.ProcessEnv)).toEqual([]);
  });
});
