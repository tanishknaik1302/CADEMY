import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const { dayKey, distinctPerDay, perDay } = await import('./analytics');

describe('analytics helpers', () => {
  const now = new Date('2026-10-04T15:00:00Z');

  it('counts moments per day over the last days, oldest first, with empty days as zero', () => {
    const days = perDay(['2026-10-04T01:00:00Z', '2026-10-04T23:00:00Z', '2026-10-02T12:00:00Z', '2025-01-01T00:00:00Z'], now, 3);
    expect(days).toEqual([
      { day: '2026-10-02', n: 1 },
      { day: '2026-10-03', n: 0 },
      { day: '2026-10-04', n: 2 },
    ]);
  });

  it('counts each person once per day', () => {
    const days = distinctPerDay(
      [
        { userId: 'a', at: '2026-10-04T01:00:00Z' },
        { userId: 'a', at: '2026-10-04T09:00:00Z' },
        { userId: 'b', at: '2026-10-04T10:00:00Z' },
        { userId: 'a', at: '2026-10-03T10:00:00Z' },
      ],
      now,
      2,
    );
    expect(days).toEqual([
      { day: '2026-10-03', n: 1 },
      { day: '2026-10-04', n: 2 },
    ]);
  });

  it('keys days in UTC', () => {
    expect(dayKey('2026-10-04T23:30:00-07:00')).toBe('2026-10-05');
  });
});
