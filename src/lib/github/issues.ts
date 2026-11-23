import { serverLogger } from '@/lib/server-logger';

import type { GitHubIssue } from '@/lib/feedback/cards';
import { buildIssueTitle } from '@/lib/feedback/title';

const GITHUB_API_BASE = 'https://api.github.com';
const GITHUB_REPO = 'spirit-of-tap/Tappka';
const GITHUB_REQUEST_TIMEOUT_MS = 5_000;
const GITHUB_ISSUES_CACHE_SECONDS = 60;
const ISSUE_LIST_PAGE_SIZE = 100;
/** GitHub search exposes at most 1000 results, so 10 pages is the ceiling. */
const ISSUE_LIST_MAX_PAGES = 10;
const ISSUE_SEARCH_QUERY = `repo:${GITHUB_REPO} type:issue`;
const FEEDBACK_ISSUE_LABEL = 'idea';
const ISSUE_FOOTER = '_Zasláno přes zpětnou vazbu v Tappce._';

export interface CreatedIssue {
  number: number;
  url: string;
}

interface GitHubIssueResponse {
  number?: unknown;
  title?: unknown;
  body?: unknown;
  state?: unknown;
  labels?: unknown;
  html_url?: unknown;
  created_at?: unknown;
  comments?: unknown;
  pull_request?: unknown;
}

function githubHeaders(token?: string): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function buildIssueBody(body: string): string {
  const quoted = body
    .split('\n')
    .map((line) => (line.trim().length > 0 ? `> ${line}` : '>'))
    .join('\n');
  return `${quoted}\n\n${ISSUE_FOOTER}`;
}

function readLabels(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((label) => {
    if (typeof label === 'string') return [label];
    if (label && typeof label === 'object' && 'name' in label) {
      const name = (label as { name?: unknown }).name;
      return typeof name === 'string' ? [name] : [];
    }
    return [];
  });
}

function mapIssue(raw: GitHubIssueResponse): GitHubIssue | null {
  if (raw.pull_request) return null;
  if (typeof raw.number !== 'number') return null;
  if (typeof raw.title !== 'string') return null;
  if (raw.state !== 'open' && raw.state !== 'closed') return null;
  if (typeof raw.html_url !== 'string' || typeof raw.created_at !== 'string') return null;

  return {
    number: raw.number,
    title: raw.title,
    body: typeof raw.body === 'string' ? raw.body : '',
    state: raw.state,
    labels: readLabels(raw.labels),
    url: raw.html_url,
    createdAt: raw.created_at,
    comments: typeof raw.comments === 'number' ? raw.comments : 0,
  };
}

/**
 * Creates the GitHub issue for a feedback note. Never throws: the note is
 * already stored, so a GitHub outage only means it gets no issue link.
 */
export async function createFeedbackIssue(body: string): Promise<CreatedIssue | null> {
  const token = process.env.GITHUB_ISSUES_TOKEN;
  if (!token) {
    serverLogger.console.warn('github.issue.create skipped: GITHUB_ISSUES_TOKEN is not set');
    return null;
  }

  try {
    const response = await fetch(`${GITHUB_API_BASE}/repos/${GITHUB_REPO}/issues`, {
      method: 'POST',
      headers: {
        ...githubHeaders(token),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: buildIssueTitle(body),
        body: buildIssueBody(body),
        labels: [FEEDBACK_ISSUE_LABEL],
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(GITHUB_REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      serverLogger.console.error('github.issue.create failed', { status: response.status });
      return null;
    }

    const issue = (await response.json()) as GitHubIssueResponse;
    if (typeof issue.number !== 'number' || typeof issue.html_url !== 'string') {
      serverLogger.console.error('github.issue.create returned an unexpected payload');
      return null;
    }

    return { number: issue.number, url: issue.html_url };
  } catch (error) {
    serverLogger.console.error('github.issue.create error', { error: String(error) });
    return null;
  }
}

/**
 * Mirrors the whole repository: GitHub's search endpoint filters out the ~96%
 * of this repo's core issue list that are pull requests, so all 61 issues fit
 * in one page. Cached for a minute. The repo is public, so reads work without
 * a token (10 searches/min); a token lifts that to 30/min. A missing or failing
 * API yields an empty list; the board then falls back to notes only.
 */
export async function listGitHubIssues(): Promise<GitHubIssue[]> {
  const issues: GitHubIssue[] = [];
  const token = process.env.GITHUB_ISSUES_TOKEN;

  try {
    for (let page = 1; page <= ISSUE_LIST_MAX_PAGES; page += 1) {
      const url =
        `${GITHUB_API_BASE}/search/issues` +
        `?q=${encodeURIComponent(ISSUE_SEARCH_QUERY)}` +
        `&sort=created&order=desc&per_page=${ISSUE_LIST_PAGE_SIZE}&page=${page}`;
      const response = await fetch(url, {
        headers: githubHeaders(token),
        cache: 'force-cache',
        next: { revalidate: GITHUB_ISSUES_CACHE_SECONDS },
        signal: AbortSignal.timeout(GITHUB_REQUEST_TIMEOUT_MS),
      });

      if (!response.ok) {
        serverLogger.console.error('github.issue.list failed', { status: response.status });
        break;
      }

      const payload = (await response.json()) as { items?: unknown };
      if (!Array.isArray(payload.items)) break;

      for (const raw of payload.items as GitHubIssueResponse[]) {
        const issue = mapIssue(raw);
        if (issue) issues.push(issue);
      }

      if (payload.items.length < ISSUE_LIST_PAGE_SIZE) break;
    }
  } catch (error) {
    serverLogger.console.error('github.issue.list error', { error: String(error) });
  }

  return issues;
}
