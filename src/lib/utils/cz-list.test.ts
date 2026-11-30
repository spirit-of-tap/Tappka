import { describe, expect, it } from 'vitest';

import { formatCzList } from './cz-list';

describe('formatCzList', () => {
  it('returns an empty string for no items', () => {
    expect(formatCzList([])).toBe('');
  });

  it('returns the single item as-is', () => {
    expect(formatCzList(['telefon'])).toBe('telefon');
  });

  it('joins two items with "a"', () => {
    expect(formatCzList(['telefon', 'osobní e-mail'])).toBe('telefon a osobní e-mail');
  });

  it('joins three or more items with commas and a final "a"', () => {
    expect(formatCzList(['telefon', 'osobní e-mail', 'narozeniny'])).toBe('telefon, osobní e-mail a narozeniny');
    expect(formatCzList(['a', 'b', 'c', 'd'])).toBe('a, b, c a d');
  });
});
