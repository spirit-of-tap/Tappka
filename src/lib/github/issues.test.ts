import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFeedbackIssue, listGitHubIssues } from './issues';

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

  it('returns null on a non-2xx response', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'nope' }, { ok: false, status: 422 }));

    await expect(createFeedbackIssue('Nápad')).resolves.toBeNull();
  });

  it('returns null when the request throws', async () => {
    fetchMock.mockRejectedValueOnce(new Error('network down'));

    await expect(createFeedbackIssue('Nápad')).resolves.toBeNull();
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

  it('queries only issues, not pull requests', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ items: [] }));

    await listGitHubIssues();

    expect(fetchMock.mock.calls[0][0]).toContain('/search/issues?');
    expect(decodeURIComponent(fetchMock.mock.calls[0][0])).toContain(
      'repo:spirit-of-tap/Tappka type:issue',
    );
  });

  it('normalizes the search result', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        total_count: 1,
        items: [
          rawIssue(12, {
            title: 'Přidejte tmavý režim',
            body: '> Přidejte tmavý režim',
            labels: [{ name: 'idea' }, { name: 'portfolio' }],
            comments: 2,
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
        labels: ['idea', 'portfolio'],
        url: 'https://github.com/spirit-of-tap/Tappka/issues/12',
        createdAt: '2026-07-09T10:00:00Z',
        comments: 2,
      },
    ]);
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
