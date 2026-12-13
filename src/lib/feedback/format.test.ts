import { describe, expect, it } from 'vitest';

import { formatRelativeCz, initials } from './format';

const NOW = new Date('2026-11-23T12:00:00Z');

describe('formatRelativeCz', () => {
  it('formats recent times in Czech', () => {
    expect(formatRelativeCz('2026-11-23T11:30:00Z', NOW)).toBe('před 30 minutami');
    expect(formatRelativeCz('2026-11-22T12:00:00Z', NOW)).toBe('včera');
    expect(formatRelativeCz('2026-11-20T12:00:00Z', NOW)).toBe('před 3 dny');
  });

  it('switches to months and years', () => {
    expect(formatRelativeCz('2026-09-23T12:00:00Z', NOW)).toBe('před 2 měsíci');
    expect(formatRelativeCz('2024-11-01T12:00:00Z', NOW)).toBe('před 2 lety');
  });
});

describe('initials', () => {
  it('takes the first letters of the first and last word', () => {
    expect(initials('Jan Novák')).toBe('JN');
    expect(initials('anna-marie svobodová')).toBe('AS');
  });

  it('falls back to two letters of a single word', () => {
    expect(initials('kulo')).toBe('KU');
  });
});
