import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  ISSUE_TITLE_MAX_LENGTH,
  buildIssueTitle,
  createFeedbackIssue,
  listIssueStatuses,
} from './issues';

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

describe('buildIssueTitle', () => {
  it('uses the first line verbatim', () => {
    expect(buildIssueTitle('Přidejte tmavý režim')).toBe('Přidejte tmavý režim');
  });

  it('skips empty leading lines', () => {
    expect(buildIssueTitle('\n\n  Až potom\nzbytek')).toBe('Až potom');
  });

  it('strips common markdown markers', () => {
    expect(buildIssueTitle('## Nadpis')).toBe('Nadpis');
    expect(buildIssueTitle('> citace')).toBe('citace');
    expect(buildIssueTitle('- položka')).toBe('položka');
    expect(buildIssueTitle('1. položka')).toBe('položka');
    expect(buildIssueTitle('**tučně** a `kód`')).toBe('tučně a kód');
  });

  it('collapses inner whitespace', () => {
    expect(buildIssueTitle('příliš    mnoho     mezer')).toBe('příliš mnoho mezer');
  });

  it('truncates long titles at a word boundary', () => {
    const title = buildIssueTitle(
      'Tohle je opravdu velmi dlouhý nadpis, který rozhodně přesahuje limit sedmdesáti dvou znaků',
    );

    expect([...title].length).toBeLessThanOrEqual(ISSUE_TITLE_MAX_LENGTH);
    expect(title.endsWith('…')).toBe(true);
    expect(title).not.toContain('  ');
  });

  it('falls back when the note has no usable text', () => {
    expect(buildIssueTitle('   \n\n  ')).toBe('Zpětná vazba z Tappky');
  });
});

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

describe('listIssueStatuses', () => {
  it('returns an empty map without a token', async () => {
    delete process.env.GITHUB_ISSUES_TOKEN;

    await expect(listIssueStatuses()).resolves.toEqual(new Map());
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('maps issue numbers to state and labels, skipping pull requests', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse([
        { number: 12, state: 'open', labels: [{ name: 'idea' }, { name: 'portfolio' }] },
        { number: 13, state: 'closed', labels: [{ name: 'feature' }] },
        { number: 14, state: 'open', labels: [], pull_request: { url: 'x' } },
      ]),
    );

    const result = await listIssueStatuses();

    expect(result.get(12)).toEqual({ state: 'open', labels: ['idea', 'portfolio'] });
    expect(result.get(13)).toEqual({ state: 'closed', labels: ['feature'] });
    expect(result.has(14)).toBe(false);
  });

  it('follows pagination until a short page', async () => {
    const fullPage = Array.from({ length: 100 }, (_, index) => ({
      number: index + 1,
      state: 'open',
      labels: [],
    }));
    fetchMock
      .mockResolvedValueOnce(jsonResponse(fullPage))
      .mockResolvedValueOnce(jsonResponse([{ number: 101, state: 'closed', labels: [] }]));

    const result = await listIssueStatuses();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.get(101)).toEqual({ state: 'closed', labels: [] });
  });

  it('caches the response for a minute', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([]));

    await listIssueStatuses();

    expect(fetchMock.mock.calls[0][1].next).toEqual({ revalidate: 60 });
  });

  it('returns an empty map when GitHub fails', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'boom' }, { ok: false, status: 500 }));

    await expect(listIssueStatuses()).resolves.toEqual(new Map());
  });
});
