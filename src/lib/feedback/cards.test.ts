import { describe, expect, it } from 'vitest';

import { buildFeedbackCards, cardFromNote, type GitHubIssue } from './cards';
import type { FeedbackWithAuthor } from './types';

function note(overrides: Partial<FeedbackWithAuthor> = {}): FeedbackWithAuthor {
  return {
    id: 'n1',
    author_profile_id: 'p1',
    body: 'Přidejte tmavý režim',
    resolved_at: null,
    created_by_profile_id: 'p1',
    updated_by_profile_id: 'p1',
    github_issue_number: null,
    github_issue_url: null,
    created_at: '2026-07-09T10:00:00.000Z',
    updated_at: '2026-07-09T10:00:00.000Z',
    author: { id: 'p1', name: 'Jan Novák', picture: null, role: 'student' },
    ...overrides,
  };
}

function issue(overrides: Partial<GitHubIssue> = {}): GitHubIssue {
  return {
    number: 123,
    title: 'Přidejte tmavý režim',
    body: '> Přidejte tmavý režim',
    state: 'open',
    labels: ['idea'],
    url: 'https://github.com/spirit-of-tap/Tappka/issues/123',
    createdAt: '2026-07-09T10:00:00.000Z',
    comments: 0,
    ...overrides,
  };
}

describe('buildFeedbackCards', () => {
  it('renders every GitHub issue, even without a linked note', () => {
    const { active } = buildFeedbackCards([issue()], []);

    expect(active).toHaveLength(1);
    expect(active[0]).toMatchObject({
      id: 'issue:123',
      noteId: null,
      title: 'Přidejte tmavý režim',
      body: '> Přidejte tmavý režim',
      progress: 'idea',
      issueUrl: 'https://github.com/spirit-of-tap/Tappka/issues/123',
      comments: 0,
      author: null,
    });
  });

  it('attributes an issue to the note author', () => {
    const linked = note({ github_issue_number: 123 });
    const { active } = buildFeedbackCards([issue()], [linked]);

    expect(active[0].noteId).toBe('n1');
    expect(active[0].author).toEqual(linked.author);
  });

  it('derives progress from the issue state and labels', () => {
    const { active, done } = buildFeedbackCards(
      [
        issue({ number: 1, labels: ['feature'] }),
        issue({ number: 2, labels: ['bug'] }),
        issue({ number: 3, state: 'closed', labels: ['bug'] }),
      ],
      [],
    );

    expect(active.map((card) => [card.id, card.progress])).toEqual([
      ['issue:1', 'in_progress'],
      ['issue:2', 'bug'],
    ]);
    expect(done.map((card) => [card.id, card.progress])).toEqual([['issue:3', 'done']]);
  });

  it('adds notes that have no issue at all', () => {
    const legacy = note({ id: 'legacy', body: 'Starý nápad' });
    const { active } = buildFeedbackCards([], [legacy]);

    expect(active).toHaveLength(1);
    expect(active[0]).toMatchObject({
      id: 'note:legacy',
      noteId: 'legacy',
      title: 'Starý nápad',
      progress: 'unlinked',
      issueUrl: null,
    });
  });

  it('keeps a linked note visible when the issue list is unavailable', () => {
    const linked = note({
      github_issue_number: 123,
      github_issue_url: 'https://github.com/spirit-of-tap/Tappka/issues/123',
    });
    const { active } = buildFeedbackCards([], [linked]);

    expect(active).toHaveLength(1);
    expect(active[0]).toMatchObject({ id: 'note:n1', noteId: 'n1', progress: 'idea' });
  });

  it('sorts each group newest first', () => {
    const { active, done } = buildFeedbackCards(
      [
        issue({ number: 1, createdAt: '2026-01-01T00:00:00Z' }),
        issue({ number: 2, createdAt: '2026-03-01T00:00:00Z' }),
        issue({ number: 3, state: 'closed', createdAt: '2026-02-01T00:00:00Z' }),
      ],
      [],
    );

    expect(active.map((card) => card.id)).toEqual(['issue:2', 'issue:1']);
    expect(done.map((card) => card.id)).toEqual(['issue:3']);
  });
});

describe('cardFromNote', () => {
  it('shows a freshly posted linked note as an idea', () => {
    const card = cardFromNote(note({ github_issue_number: 5 }));

    expect(card).toMatchObject({ id: 'note:n1', progress: 'idea', noteId: 'n1' });
  });

  it('shows a resolved legacy note as done', () => {
    const card = cardFromNote(note({ resolved_at: '2026-01-01T00:00:00Z' }));

    expect(card.progress).toBe('done');
  });

  it('builds a title from the note body', () => {
    const card = cardFromNote(note({ body: '## Název\n\nDetail' }));

    expect(card.title).toBe('Název');
  });
});
