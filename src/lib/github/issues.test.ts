import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFeedbackIssue, createFeedbackIssueWithDiagnostics, listGitHubIssueComments, listGitHubIssues } from './issues';

const TOKEN = 'test-token';
const API = 'https://api.github.com/repos/spirit-of-tap/Tappka/issues';

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  process.env.GITHUB_ISSUES_TOKEN = TOKEN;
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.GITHUB_ISSUES_TOKEN;
});

function jsonResponse(body: unknown, init: { ok?: boolean; status?: number } = {}): Response {
  return {
    ok: init.ok ?? true,
    status: init.status ?? 200,
    json: async () => body,
  } as Response;
}

function rawIssue(number: number, overrides: Record<string, unknown> = {}) {
  return {
    number,
    title: `Issue ${number}`,
    body: '',
    state: 'open',
    labels: [],
    html_url: `https://github.com/spirit-of-tap/Tappka/issues/${number}`,
    created_at: '2026-07-09T10:00:00Z',
    comments: 0,
    ...overrides,
  };
}

describe('createFeedbackIssue', () => {
  it('returns null without calling GitHub when no token is configured', async () => {
    delete process.env.GITHUB_ISSUES_TOKEN;

    await expect(createFeedbackIssue('Nápad')).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('creates an idea issue with the note quoted in the body', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ number: 123, html_url: 'https://github.com/spirit-of-tap/Tappka/issues/123' }),
    );

    await expect(createFeedbackIssue('Přidejte tmavý režim')).resolves.toEqual({
      number: 123,
      url: 'https://github.com/spirit-of-tap/Tappka/issues/123',
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(API);
    expect(init.method).toBe('POST');
    expect(init.headers.Authorization).toBe(`Bearer ${TOKEN}`);

    const payload = JSON.parse(init.body);
    expect(payload.title).toBe('Přidejte tmavý režim');
    expect(payload.labels).toEqual(['idea']);
    expect(payload.body).toContain('> Přidejte tmavý režim');
    expect(payload.body).toContain('Tappce');
  });

  it('labels a bug report as bug', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ number: 124, html_url: 'https://github.com/x/y/issues/124' }));

    await createFeedbackIssue('Nefunguje export', 'bug');

    expect(JSON.parse(fetchMock.mock.calls[0][1].body).labels).toEqual(['bug']);
  });

  it('returns null on a non-2xx response', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'nope' }, { ok: false, status: 422 }));

    await expect(createFeedbackIssue('Nápad')).resolves.toBeNull();
  });

  it('returns null when the request throws', async () => {
    fetchMock.mockRejectedValueOnce(new Error('network down'));

    await expect(createFeedbackIssue('Nápad')).resolves.toBeNull();
  });
});

describe('createFeedbackIssueWithDiagnostics', () => {
  it('reports skipped_no_token without calling GitHub', async () => {
    delete process.env.GITHUB_ISSUES_TOKEN;

    const result = await createFeedbackIssueWithDiagnostics('Nápad');

    expect(result.issue).toBeNull();
    expect(result.debug.status).toBe('skipped_no_token');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports created on success', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ number: 7, html_url: 'https://github.com/spirit-of-tap/Tappka/issues/7' }),
    );

    const result = await createFeedbackIssueWithDiagnostics('Nápad');

    expect(result.issue).toEqual({ number: 7, url: 'https://github.com/spirit-of-tap/Tappka/issues/7' });
    expect(result.debug.status).toBe('created');
  });

  it('reports the HTTP status on failure', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'nope' }, { ok: false, status: 422 }));

    const result = await createFeedbackIssueWithDiagnostics('Nápad');

    expect(result.issue).toBeNull();
    expect(result.debug.status).toBe('http_error');
    expect(result.debug.httpStatus).toBe(422);
  });

  it('reports network errors', async () => {
    fetchMock.mockRejectedValueOnce(new Error('network down'));

    const result = await createFeedbackIssueWithDiagnostics('Nápad');

    expect(result.issue).toBeNull();
    expect(result.debug.status).toBe('network_error');
  });
});

describe('listGitHubIssues', () => {
  it('reads public issues without a token', async () => {
    delete process.env.GITHUB_ISSUES_TOKEN;
    fetchMock.mockResolvedValueOnce(jsonResponse({ items: [rawIssue(12)] }));

    const issues = await listGitHubIssues();

    expect(issues).toHaveLength(1);
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined();
  });

  it('authenticates the read when a token exists', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ items: [] }));

    await listGitHubIssues();

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe(`Bearer ${TOKEN}`);
  });

  it('queries only non-portfolio issues, not pull requests', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ items: [] }));

    await listGitHubIssues();

    expect(fetchMock.mock.calls[0][0]).toContain('/search/issues?');
    const query = decodeURIComponent(fetchMock.mock.calls[0][0]);
    expect(query).toContain('repo:spirit-of-tap/Tappka type:issue');
    expect(query).toContain('-label:portfolio');
  });

  it('normalizes the search result', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        total_count: 1,
        items: [
          rawIssue(12, {
            title: 'Přidejte tmavý režim',
            body: '> Přidejte tmavý režim',
            labels: [{ name: 'idea' }],
            comments: 2,
            state_reason: null,
          }),
          { number: 14, title: 'missing state' },
        ],
      }),
    );

    const issues = await listGitHubIssues();

    expect(issues).toEqual([
      {
        number: 12,
        title: 'Přidejte tmavý režim',
        body: '> Přidejte tmavý režim',
        state: 'open',
        labels: ['idea'],
        url: 'https://github.com/spirit-of-tap/Tappka/issues/12',
        createdAt: '2026-07-09T10:00:00Z',
        comments: 2,
        stateReason: null,
        closedAt: null,
        author: null,
      },
    ]);
  });

  it('maps the issue author and avatar so the board can show the owner', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        items: [
          rawIssue(7, { user: { login: 'kulo', avatar_url: 'https://avatars.githubusercontent.com/u/1' } }),
          rawIssue(8, { user: { login: 'someone' } }),
          rawIssue(9, { user: null }),
        ],
      }),
    );

    const issues = await listGitHubIssues();

    expect(issues.map((issue) => issue.author)).toEqual([
      { login: 'kulo', avatarUrl: 'https://avatars.githubusercontent.com/u/1' },
      { login: 'someone', avatarUrl: null },
      null,
    ]);
  });

  it('keeps the close reason so declined ideas are not shown as done', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        items: [rawIssue(3, { state: 'closed', state_reason: 'not_planned', closed_at: '2026-08-01T00:00:00Z' })],
      }),
    );

    const [issue] = await listGitHubIssues();

    expect(issue).toMatchObject({ state: 'closed', stateReason: 'not_planned', closedAt: '2026-08-01T00:00:00Z' });
  });

  it('follows pagination until a short page', async () => {
    const fullPage = Array.from({ length: 100 }, (_, index) => rawIssue(index + 1));
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ items: fullPage }))
      .mockResolvedValueOnce(
        jsonResponse({ items: [rawIssue(101, { state: 'closed' })] }),
      );

    const issues = await listGitHubIssues();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(issues).toHaveLength(101);
    expect(issues.at(-1)?.number).toBe(101);
  });

  it('caches the response for a minute', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ items: [] }));

    await listGitHubIssues();

    expect(fetchMock.mock.calls[0][1].next).toEqual({ revalidate: 60 });
  });

  it('returns an empty list when GitHub fails', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'boom' }, { ok: false, status: 500 }));

    await expect(listGitHubIssues()).resolves.toEqual([]);
  });

  it('returns an empty list when the request throws', async () => {
    fetchMock.mockRejectedValueOnce(new Error('network down'));

    await expect(listGitHubIssues()).resolves.toEqual([]);
  });
});

describe('listGitHubIssueComments', () => {
  it('normalizes comments and marks the team by author association', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse([
        {
          id: 1,
          body: 'Díky, dáváme do plánu.',
          user: { login: 'kulo', avatar_url: 'https://avatars.githubusercontent.com/u/1' },
          author_association: 'MEMBER',
          created_at: '2026-08-01T10:00:00Z',
          html_url: 'https://github.com/spirit-of-tap/Tappka/issues/5#issuecomment-1',
        },
        { id: 2, body: '+1', user: { login: 'someone' }, author_association: 'NONE', created_at: '2026-08-02T10:00:00Z' },
        { body: 'malformed' },
      ]),
    );

    const comments = await listGitHubIssueComments(5);

    expect(fetchMock.mock.calls[0][0]).toContain('/repos/spirit-of-tap/Tappka/issues/5/comments');
    expect(comments).toEqual([
      {
        id: 1,
        body: 'Díky, dáváme do plánu.',
        author: 'kulo',
        avatarUrl: 'https://avatars.githubusercontent.com/u/1',
        isTeam: true,
        createdAt: '2026-08-01T10:00:00Z',
        url: 'https://github.com/spirit-of-tap/Tappka/issues/5#issuecomment-1',
      },
      {
        id: 2,
        body: '+1',
        author: 'someone',
        avatarUrl: null,
        isTeam: false,
        createdAt: '2026-08-02T10:00:00Z',
        url: '',
      },
    ]);
  });

  it('returns null when GitHub fails, so the UI can tell it from no comments', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'boom' }, { ok: false, status: 502 }));

    await expect(listGitHubIssueComments(5)).resolves.toBeNull();
  });

  it('returns null when the request throws', async () => {
    fetchMock.mockRejectedValueOnce(new Error('network down'));

    await expect(listGitHubIssueComments(5)).resolves.toBeNull();
  });
});
