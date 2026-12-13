import { serverLogger } from '@/lib/server-logger';

import type { GitHubIssue, GitHubIssueAuthor } from '@/lib/feedback/cards';
import { FEEDBACK_ISSUE_FOOTER } from '@/lib/feedback/content';
import { FEEDBACK_KIND_LABELS, type FeedbackKind, type IssueStateReason } from '@/lib/feedback/status';
import { buildIssueTitle } from '@/lib/feedback/title';

const GITHUB_API_BASE = 'https://api.github.com';
const GITHUB_REPO = 'spirit-of-tap/Tappka';
const GITHUB_REQUEST_TIMEOUT_MS = 5_000;
const GITHUB_ISSUES_CACHE_SECONDS = 60;
const ISSUE_LIST_PAGE_SIZE = 100;
/** GitHub search exposes at most 1000 results, so 10 pages is the ceiling. */
const ISSUE_LIST_MAX_PAGES = 10;
const ISSUE_SEARCH_QUERY = `repo:${GITHUB_REPO} type:issue -label:portfolio`;
const ISSUE_COMMENTS_PAGE_SIZE = 100;
/** Who counts as "the team" when a comment is shown on the board. */
const TEAM_ASSOCIATIONS = new Set(['OWNER', 'MEMBER', 'COLLABORATOR']);

export interface CreatedIssue {
  number: number;
  url: string;
}

interface GitHubIssueResponse {
  number?: unknown;
  title?: unknown;
  body?: unknown;
  state?: unknown;
  state_reason?: unknown;
  closed_at?: unknown;
  labels?: unknown;
  html_url?: unknown;
  created_at?: unknown;
  comments?: unknown;
  pull_request?: unknown;
  user?: unknown;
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
  return `${quoted}\n\n${FEEDBACK_ISSUE_FOOTER}`;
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

function readIssueAuthor(value: unknown): GitHubIssueAuthor | null {
  if (!value || typeof value !== 'object') return null;
  const user = value as Record<string, unknown>;
  if (typeof user.login !== 'string' || user.login.length === 0) return null;
  return {
    login: user.login,
    avatarUrl: typeof user.avatar_url === 'string' ? user.avatar_url : null,
  };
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
    stateReason: readStateReason(raw.state_reason),
    closedAt: typeof raw.closed_at === 'string' ? raw.closed_at : null,
    author: readIssueAuthor(raw.user),
  };
}

function readStateReason(value: unknown): IssueStateReason {
  return value === 'completed' || value === 'not_planned' || value === 'reopened' ? value : null;
}


/**
 * Creates the GitHub issue for a feedback note. Never throws: the note is
 * already stored, so a GitHub outage only means it gets no issue link.
 */
export async function createFeedbackIssue(body: string, kind: FeedbackKind = 'idea'): Promise<CreatedIssue | null> {
  const result = await createFeedbackIssueWithDiagnostics(body, kind);
  return result.issue;
}

/** Machine-readable outcome for preview debugging (never includes the token). */
export interface FeedbackIssueDebug {
  status: 'created' | 'skipped_no_token' | 'http_error' | 'network_error' | 'invalid_payload';
  httpStatus?: number;
  detail?: string;
  vercelEnv?: string;
}

function previewEnv(): string {
  return process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? 'unknown';
}

function truncateDetail(value: string, maxLength = 300): string {
  return value.length > maxLength ? `${value.slice(0, maxLength)}…` : value;
}

/**
 * Same as {@link createFeedbackIssue} but also reports *why* it did (not)
 * create an issue. The wrapper above keeps the original signature so existing
 * callers and tests stay untouched; the feedback route uses this variant so
 * preview deployments can surface the reason in logs and the API response.
 */
export async function createFeedbackIssueWithDiagnostics(
  body: string,
  kind: FeedbackKind = 'idea',
): Promise<{ issue: CreatedIssue | null; debug: FeedbackIssueDebug }> {
  const vercelEnv = previewEnv();
  const token = process.env.GITHUB_ISSUES_TOKEN;
  if (!token) {
    serverLogger.console.warn('github.issue.create skipped: GITHUB_ISSUES_TOKEN is not set', { vercelEnv });
    return { issue: null, debug: { status: 'skipped_no_token', vercelEnv } };
  }

  serverLogger.console.log('github.issue.create start', { kind, vercelEnv, bodyLength: body.length });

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
        labels: [FEEDBACK_KIND_LABELS[kind]],
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(GITHUB_REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      const rawDetail =
        typeof response.text === 'function' ? await response.text().catch(() => '') : '';
      const detail = truncateDetail(rawDetail);
      serverLogger.console.error('github.issue.create failed', {
        status: response.status,
        vercelEnv,
        detail: detail || undefined,
      });
      return { issue: null, debug: { status: 'http_error', httpStatus: response.status, detail, vercelEnv } };
    }

    const issue = (await response.json()) as GitHubIssueResponse;
    if (typeof issue.number !== 'number' || typeof issue.html_url !== 'string') {
      serverLogger.console.error('github.issue.create returned an unexpected payload', { vercelEnv });
      return { issue: null, debug: { status: 'invalid_payload', vercelEnv } };
    }

    serverLogger.console.log('github.issue.create ok', { issueNumber: issue.number, vercelEnv });
    return { issue: { number: issue.number, url: issue.html_url }, debug: { status: 'created', vercelEnv } };
  } catch (error) {
    const detail = truncateDetail(error instanceof Error ? error.message : String(error));
    serverLogger.console.error('github.issue.create error', { vercelEnv, detail });
    return { issue: null, debug: { status: 'network_error', detail, vercelEnv } };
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

export interface GitHubIssueComment {
  id: number;
  body: string;
  author: string;
  avatarUrl: string | null;
  isTeam: boolean;
  createdAt: string;
  url: string;
}

interface GitHubCommentResponse {
  id?: unknown;
  body?: unknown;
  user?: unknown;
  author_association?: unknown;
  created_at?: unknown;
  html_url?: unknown;
}

function mapComment(raw: GitHubCommentResponse): GitHubIssueComment | null {
  if (typeof raw.id !== 'number' || typeof raw.created_at !== 'string') return null;
  const user = raw.user && typeof raw.user === 'object' ? (raw.user as Record<string, unknown>) : {};
  const login = typeof user.login === 'string' ? user.login : 'GitHub';
  return {
    id: raw.id,
    body: typeof raw.body === 'string' ? raw.body : '',
    author: login,
    avatarUrl: typeof user.avatar_url === 'string' ? user.avatar_url : null,
    isTeam:
      typeof raw.author_association === 'string' && TEAM_ASSOCIATIONS.has(raw.author_association),
    createdAt: raw.created_at,
    url: typeof raw.html_url === 'string' ? raw.html_url : '',
  };
}

/**
 * The discussion on one issue, oldest first. Loaded only when someone opens
 * the detail, cached like the issue list. Failures yield `null` so the UI can
 * tell "no comments" from "GitHub unavailable".
 */
export async function listGitHubIssueComments(issueNumber: number): Promise<GitHubIssueComment[] | null> {
  const token = process.env.GITHUB_ISSUES_TOKEN;
  try {
    const response = await fetch(
      `${GITHUB_API_BASE}/repos/${GITHUB_REPO}/issues/${issueNumber}/comments?per_page=${ISSUE_COMMENTS_PAGE_SIZE}`,
      {
        headers: githubHeaders(token),
        cache: 'force-cache',
        next: { revalidate: GITHUB_ISSUES_CACHE_SECONDS },
        signal: AbortSignal.timeout(GITHUB_REQUEST_TIMEOUT_MS),
      },
    );
    if (!response.ok) {
      serverLogger.console.error('github.issue.comments failed', { status: response.status, issueNumber });
      return null;
    }
    const payload = (await response.json()) as unknown;
    if (!Array.isArray(payload)) return null;
    return payload.flatMap((raw: GitHubCommentResponse) => {
      const comment = mapComment(raw);
      return comment ? [comment] : [];
    });
  } catch (error) {
    serverLogger.console.error('github.issue.comments error', { error: String(error), issueNumber });
    return null;
  }
}
