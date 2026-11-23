import { describe, expect, it } from 'vitest';

import {
  FEEDBACK_PROGRESS_BADGE_CLASSES,
  FEEDBACK_PROGRESS_LABELS,
  deriveIssueProgress,
  deriveNoteProgress,
} from './status';

describe('deriveIssueProgress', () => {
  it('returns done when the issue is closed', () => {
    expect(deriveIssueProgress('closed', ['feature'])).toBe('done');
  });

  it('returns in_progress for an open issue labeled feature', () => {
    expect(deriveIssueProgress('open', ['feature', 'portfolio'])).toBe('in_progress');
  });

  it('returns bug for an open issue labeled bug', () => {
    expect(deriveIssueProgress('open', ['bug'])).toBe('bug');
  });

  it('returns idea for an open issue with no progress label', () => {
    expect(deriveIssueProgress('open', ['idea'])).toBe('idea');
    expect(deriveIssueProgress('open', [])).toBe('idea');
  });
});

describe('deriveNoteProgress', () => {
  it('treats a resolved note without an issue as done', () => {
    expect(deriveNoteProgress('2026-01-01T00:00:00Z')).toBe('done');
  });

  it('marks an unresolved note without an issue as unlinked', () => {
    expect(deriveNoteProgress(null)).toBe('unlinked');
  });
});

describe('feedback progress presentation', () => {
  it('labels every progress state', () => {
    expect(FEEDBACK_PROGRESS_LABELS).toEqual({
      idea: 'Nápad',
      in_progress: 'V přípravě',
      bug: 'Chyba',
      done: 'Hotovo',
      unlinked: 'Bez issue',
    });
  });

  it('defines badge classes for every progress state', () => {
    for (const progress of Object.keys(FEEDBACK_PROGRESS_LABELS)) {
      expect(FEEDBACK_PROGRESS_BADGE_CLASSES[progress as keyof typeof FEEDBACK_PROGRESS_LABELS])
        .toContain('text-');
    }
  });
});
