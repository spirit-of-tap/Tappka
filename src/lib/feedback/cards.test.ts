import { describe, expect, it } from 'vitest';

import {
  buildFeedbackCards,
  cardFromNote,
  countRecentlyShipped,
  type FeedbackCard,
  type GitHubIssue,
} from './cards';
import type { FeedbackWithAuthor } from './types';

const ME = { profileId: 'p1' };
const SOMEONE = { profileId: 'p2' };

function note(overrides: Partial<FeedbackWithAuthor> = {}): FeedbackWithAuthor {
  return {
    id: 'n1',
    author_profile_id: 'p1',
    body: 'Přidejte tmavý režim\n\nVečer to svítí.',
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
    body: '> Přidejte tmavý režim\n>\n> Večer to svítí.\n\n_Zasláno přes zpětnou vazbu v Tappce._',
    state: 'open',
    stateReason: null,
    labels: [],
    url: 'https://github.com/spirit-of-tap/Tappka/issues/123',
    createdAt: '2026-07-09T10:00:00.000Z',
    closedAt: null,
    comments: 0,
    author: null,
    ...overrides,
  };
}

describe('buildFeedbackCards', () => {
  it('mirrors a team issue with clean text and no attribution', () => {
    const [card] = buildFeedbackCards([issue({ labels: ['planned'] })], [], ME);

    expect(card).toMatchObject({
      id: 'issue:123',
      issueNumber: 123,
      noteId: null,
      title: 'Přidejte tmavý režim',
      body: 'Večer to svítí.',
      stage: 'planned',
      isCommunity: false,
      isMine: false,
      author: null,
    });
  });

  it('marks issues from the form as community and as mine for the author', () => {
    const linked = note({ github_issue_number: 123 });

    expect(buildFeedbackCards([issue()], [linked], ME)[0]).toMatchObject({
      noteId: 'n1',
      isCommunity: true,
      isMine: true,
      author: linked.author,
    });
    expect(buildFeedbackCards([issue()], [linked], SOMEONE)[0].isMine).toBe(false);
  });

  it('treats the idea label as community even without a note', () => {
    expect(buildFeedbackCards([issue({ labels: ['idea'] })], [], ME)[0].isCommunity).toBe(true);
  });

  it('shows the GitHub issue author as owner when there is no note', () => {
    const githubAuthor = { login: 'kulo', avatarUrl: 'https://avatars.githubusercontent.com/u/1' };

    expect(buildFeedbackCards([issue({ author: githubAuthor })], [], ME)[0].owner).toEqual({
      name: 'kulo',
      picture: 'https://avatars.githubusercontent.com/u/1',
    });
  });

  it('prefers the note author as owner over the GitHub user', () => {
    const linked = note({ github_issue_number: 123 });
    const withAuthor = issue({ author: { login: 'tappka-bot', avatarUrl: null } });

    expect(buildFeedbackCards([withAuthor], [linked], ME)[0].owner).toEqual({
      name: 'Jan Novák',
      picture: null,
    });
  });

  it('has no owner when neither a note author nor a GitHub user exists', () => {
    expect(buildFeedbackCards([issue()], [], ME)[0].owner).toBeNull();
  });

  it('flags bugs and declined issues', () => {
    const [card] = buildFeedbackCards(
      [issue({ labels: ['bug'], state: 'closed', stateReason: 'not_planned' })],
      [],
      ME,
    );

    expect(card).toMatchObject({ isBug: true, stage: 'declined' });
  });

  it('keeps markdown, including images, in the body', () => {
    const body = '> Nápad\n> ![Snímek 1](https://x.cz/a.png)';

    expect(buildFeedbackCards([issue({ title: 'Nápad', body })], [], ME)[0].body).toBe(
      '![Snímek 1](https://x.cz/a.png)',
    );
  });

  it('never shows portfolio items', () => {
    expect(buildFeedbackCards([issue({ labels: ['portfolio'] })], [], ME)).toEqual([]);
  });

  it('keeps notes whose issue is missing, and legacy notes, as their own cards', () => {
    const cards = buildFeedbackCards(
      [],
      [note({ id: 'a', github_issue_number: 5 }), note({ id: 'b', resolved_at: '2026-07-10T00:00:00Z' })],
      ME,
    );

    expect(cards.map((card) => [card.id, card.stage, card.issueNumber])).toEqual([
      ['note:a', 'idea', 5],
      ['note:b', 'done', null],
    ]);
  });

  it('sorts newest first', () => {
    const cards = buildFeedbackCards(
      [issue({ number: 1, createdAt: '2026-01-01T00:00:00Z' }), issue({ number: 2, createdAt: '2026-02-01T00:00:00Z' })],
      [],
      ME,
    );

    expect(cards.map((card) => card.issueNumber)).toEqual([2, 1]);
  });
});

describe('cardFromNote', () => {
  it('builds the title from the first line and strips it from the text', () => {
    expect(cardFromNote(note(), ME)).toMatchObject({
      title: 'Přidejte tmavý režim',
      body: 'Večer to svítí.',
      isMine: true,
      isBug: false,
      owner: { name: 'Jan Novák', picture: null },
    });
  });

  it('marks a freshly posted bug report', () => {
    expect(cardFromNote(note(), ME, 'bug').isBug).toBe(true);
  });
});

function card(overrides: Partial<FeedbackCard>): FeedbackCard {
  return { ...cardFromNote(note(), ME), ...overrides };
}

describe('countRecentlyShipped', () => {
  it('counts community ideas finished in the last 30 days', () => {
    const now = new Date('2026-11-23T00:00:00Z');
    const count = countRecentlyShipped(
      [
        card({ id: 'recent', stage: 'done', closedAt: '2026-11-20T00:00:00Z' }),
        card({ id: 'old', stage: 'done', closedAt: '2026-01-01T00:00:00Z' }),
        card({ id: 'team', stage: 'done', closedAt: '2026-11-21T00:00:00Z', isCommunity: false }),
        card({ id: 'declined', stage: 'declined', closedAt: '2026-11-21T00:00:00Z' }),
        card({ id: 'wip', stage: 'in_progress' }),
      ],
      now,
    );

    expect(count).toBe(1);
  });
});
