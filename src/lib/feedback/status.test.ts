import { describe, expect, it } from 'vitest';

import {
  FEEDBACK_PROGRESS_BADGE_CLASSES,
  FEEDBACK_PROGRESS_LABELS,
  deriveFeedbackProgress,
  type IssueStatus,
} from './status';

function statuses(...entries: Array<[number, IssueStatus]>): Map<number, IssueStatus> {
  return new Map(entries);
}

describe('deriveFeedbackProgress', () => {
  it('returns unlinked when the note has no GitHub issue', () => {
    expect(
      deriveFeedbackProgress({ github_issue_number: null, resolved_at: null }, statuses()),
    ).toBe('unlinked');
  });

  it('treats a legacy resolved note without an issue as done', () => {
    expect(
      deriveFeedbackProgress(
        { github_issue_number: null, resolved_at: '2026-01-01T00:00:00Z' },
        statuses(),
      ),
    ).toBe('done');
  });

  it('returns done when the linked issue is closed', () => {
    expect(
      deriveFeedbackProgress(
        { github_issue_number: 12, resolved_at: null },
        statuses([12, { state: 'closed', labels: ['feature'] }]),
      ),
    ).toBe('done');
  });

  it('returns in_progress for an open issue labeled feature', () => {
    expect(
      deriveFeedbackProgress(
        { github_issue_number: 12, resolved_at: null },
        statuses([12, { state: 'open', labels: ['feature', 'portfolio'] }]),
      ),
    ).toBe('in_progress');
  });

  it('returns bug for an open issue labeled bug', () => {
    expect(
      deriveFeedbackProgress(
        { github_issue_number: 12, resolved_at: null },
        statuses([12, { state: 'open', labels: ['bug'] }]),
      ),
    ).toBe('bug');
  });

  it('returns idea for an open issue with no progress label', () => {
    expect(
      deriveFeedbackProgress(
        { github_issue_number: 12, resolved_at: null },
        statuses([12, { state: 'open', labels: ['idea'] }]),
      ),
    ).toBe('idea');
  });

  it('falls back to unlinked when the issue status is unavailable', () => {
    expect(
      deriveFeedbackProgress({ github_issue_number: 12, resolved_at: null }, statuses()),
    ).toBe('unlinked');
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
