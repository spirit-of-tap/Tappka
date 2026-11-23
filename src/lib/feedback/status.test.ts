import { describe, expect, it } from 'vitest';

import {
  FEEDBACK_STAGE_BADGE_CLASSES,
  FEEDBACK_STAGE_LABELS,
  FEEDBACK_STAGE_TRACK,
  deriveIssueStage,
  deriveNoteStage,
  stageIndex,
} from './status';

describe('deriveIssueStage', () => {
  it('treats a completed close as done', () => {
    expect(deriveIssueStage('closed', 'completed', ['in-progress'])).toBe('done');
  });

  it('treats a close without a reason as done', () => {
    expect(deriveIssueStage('closed', null, [])).toBe('done');
  });

  it('shows a not-planned close as declined, never as done', () => {
    expect(deriveIssueStage('closed', 'not_planned', ['idea'])).toBe('declined');
  });

  it('reads in-progress from the in-progress label and the legacy feature label', () => {
    expect(deriveIssueStage('open', null, ['in-progress'])).toBe('in_progress');
    expect(deriveIssueStage('open', null, ['feature'])).toBe('in_progress');
  });

  it('prefers in-progress over planned when both labels are present', () => {
    expect(deriveIssueStage('open', null, ['planned', 'in-progress'])).toBe('in_progress');
  });

  it('reads planned from the planned label', () => {
    expect(deriveIssueStage('open', 'reopened', ['planned'])).toBe('planned');
  });

  it('keeps a bug without stage labels as an idea', () => {
    expect(deriveIssueStage('open', null, ['bug'])).toBe('idea');
  });
});

describe('deriveNoteStage', () => {
  it('maps the legacy resolved_at to done', () => {
    expect(deriveNoteStage('2026-07-10T00:00:00Z')).toBe('done');
    expect(deriveNoteStage(null)).toBe('idea');
  });
});

describe('stage track', () => {
  it('orders the journey and leaves declined off the track', () => {
    expect(FEEDBACK_STAGE_TRACK).toEqual(['idea', 'planned', 'in_progress', 'done']);
    expect(stageIndex('in_progress')).toBe(2);
    expect(stageIndex('declined')).toBe(-1);
  });

  it('has a label and badge for every stage', () => {
    for (const stage of [...FEEDBACK_STAGE_TRACK, 'declined'] as const) {
      expect(FEEDBACK_STAGE_LABELS[stage]).toBeTruthy();
      expect(FEEDBACK_STAGE_BADGE_CLASSES[stage]).toBeTruthy();
    }
  });
});
