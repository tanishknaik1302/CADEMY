import { describe, expect, it } from 'vitest';
import { DIRECT_VARS, POOLED_VARS, cleanDatabaseUrl, describeDatabaseVars, findDatabaseUrl } from './url';

const env = (v: Record<string, string>) => v as unknown as NodeJS.ProcessEnv;

describe('database address', () => {
  it('cleans quotes and the psql wrapper', () => {
    expect(cleanDatabaseUrl(`  "postgres://u:p@h/db"  `)).toBe('postgres://u:p@h/db');
    expect(cleanDatabaseUrl(`psql 'postgresql://u:p@h/db?sslmode=require'`)).toBe('postgresql://u:p@h/db?sslmode=require');
  });

  it('falls back to the host integration names, in order', () => {
    expect(findDatabaseUrl(env({ POSTGRES_URL: 'postgres://a' }), [...POOLED_VARS, ...DIRECT_VARS])).toEqual({ name: 'POSTGRES_URL', url: 'postgres://a' });
    expect(findDatabaseUrl(env({ DATABASE_URL: 'oops', POSTGRES_URL: 'postgres://b' }), POOLED_VARS)?.name).toBe('POSTGRES_URL');
    expect(findDatabaseUrl(env({ DATABASE_URL: 'postgres://p', DATABASE_URL_UNPOOLED: 'postgres://d' }), [...DIRECT_VARS, ...POOLED_VARS])?.name).toBe('DATABASE_URL_UNPOOLED');
    expect(findDatabaseUrl(env({}), POOLED_VARS)).toBeNull();
  });

  it('describes the variables without their secrets', () => {
    const text = describeDatabaseVars(env({ DATABASE_URL: 'postgres://user:secret@host/db', POSTGRES_URL: 'abcdef' }));
    expect(text).toContain('DATABASE_URL: set, starts with postgres://');
    expect(text).toContain('POSTGRES_URL: set, starts with "ab…" (not a postgres:// address)');
    expect(text).not.toContain('secret');
    expect(text).toContain('DATABASE_URL_UNPOOLED: not set');
  });
});
