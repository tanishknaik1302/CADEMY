import { describe, expect, it } from 'vitest';
import { safeNextPath } from './safe-next';

describe('safeNextPath', () => {
  it('keeps same-site paths with their query and hash', () => {
    expect(safeNextPath('/projects/keychain-tag?tab=hints#steps')).toBe('/projects/keychain-tag?tab=hints#steps');
    expect(safeNextPath('/learn/level-2')).toBe('/learn/level-2');
  });

  it('falls back for anything that could leave the site', () => {
    for (const bad of ['https://evil.example', '//evil.example', '/\\evil.example', '/\t/evil.example', 'javascript:alert(1)', 'dashboard', '', undefined, null]) {
      expect(safeNextPath(bad)).toBe('/dashboard');
    }
  });

  it('uses the given fallback', () => {
    expect(safeNextPath('//x', '/learn')).toBe('/learn');
  });
});
