import { serverLogger } from '@/lib/server-logger';

import type { IssueStatus } from '@/lib/feedback/status';

const GITHUB_API_BASE = 'https://api.github.com';
const GITHUB_REPO = 'spirit-of-tap/Tappka';
const GITHUB_REQUEST_TIMEOUT_MS = 5_000;
const ISSUE_STATUS_CACHE_SECONDS = 60;
const ISSUE_LIST_PAGE_SIZE = 100;
const ISSUE_LIST_MAX_PAGES = 5;
const FEEDBACK_ISSUE_LABEL = 'idea';
const FALLBACK_TITLE = 'Zpětná vazba z Tappky';
const ISSUE_FOOTER = '_Zasláno přes zpětnou vazbu v Tappce._';

export const ISSUE_TITLE_MAX_LENGTH = 72;

const MARKDOWN_PREFIXES = [/^#{1,6}\s+/, /^>\s?/, /^[-*+]\s+/, /^\d+[.)]\s+/];
const MARKDOWN_INLINE = /[*_`~]/g;
const WHITESPACE = /\s+/g;

export interface CreatedIssue {
  number: number;
  url: string;
}

interface GitHubIssueResponse {
  number?: unknown;
  state?: unknown;
  labels?: unknown;
  pull_request?: unknown;
  html_url?: unknown;
}

function githubHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

/**
 * Issue title from the first non-empty line: markdown markers stripped,
 * whitespace collapsed, cut at a word boundary.
 */
export function buildIssueTitle(body: string): string {
  const firstLine = body
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line.length > 0);
  if (!firstLine) return FALLBACK_TITLE;

  let title = firstLine;
  for (const prefix of MARKDOWN_PREFIXES) {
    title = title.replace(prefix, '');
  }
  title = title.replace(MARKDOWN_INLINE, '').replace(WHITESPACE, ' ').trim();
  if (!title) return FALLBACK_TITLE;

  const characters = [...title];
  if (characters.length <= ISSUE_TITLE_MAX_LENGTH) return title;

  const clipped = characters.slice(0, ISSUE_TITLE_MAX_LENGTH - 1).join('');
  const lastSpace = clipped.lastIndexOf(' ');
  const shortened = lastSpace > 0 ? clipped.slice(0, lastSpace) : clipped;
  return `${shortened.trimEnd()}…`;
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
 * One bulk read for the whole board. Cached for a minute, so a burst of page
 * loads costs a single GitHub call. Missing token or API failure yields an empty
 * map: cards then show no progress badge but keep their stored issue links.
 */
export async function listIssueStatuses(): Promise<Map<number, IssueStatus>> {
  const statuses = new Map<number, IssueStatus>();
  const token = process.env.GITHUB_ISSUES_TOKEN;
  if (!token) return statuses;

  try {
    for (let page = 1; page <= ISSUE_LIST_MAX_PAGES; page += 1) {
      const url =
        `${GITHUB_API_BASE}/repos/${GITHUB_REPO}/issues` +
        `?state=all&per_page=${ISSUE_LIST_PAGE_SIZE}&sort=updated&direction=desc&page=${page}`;
      const response = await fetch(url, {
        headers: githubHeaders(token),
        cache: 'force-cache',
        next: { revalidate: ISSUE_STATUS_CACHE_SECONDS },
        signal: AbortSignal.timeout(GITHUB_REQUEST_TIMEOUT_MS),
      });

      if (!response.ok) {
        serverLogger.console.error('github.issue.list failed', { status: response.status });
        break;
      }

      const issues = (await response.json()) as unknown;
      if (!Array.isArray(issues)) break;

      for (const issue of issues as GitHubIssueResponse[]) {
        if (issue.pull_request) continue;
        if (typeof issue.number !== 'number') continue;
        if (issue.state !== 'open' && issue.state !== 'closed') continue;
        statuses.set(issue.number, { state: issue.state, labels: readLabels(issue.labels) });
      }

      if (issues.length < ISSUE_LIST_PAGE_SIZE) break;
    }
  } catch (error) {
    serverLogger.console.error('github.issue.list error', { error: String(error) });
  }

  return statuses;
}
