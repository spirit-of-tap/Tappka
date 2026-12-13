import { normalizeFeedbackMarkdown } from './content';
import {
  deriveIssueStage,
  deriveNoteStage,
  FEEDBACK_LABELS,
  type FeedbackKind,
  type FeedbackStage,
  type IssueState,
  type IssueStateReason,
} from './status';
import { buildIssueTitle } from './title';
import type { FeedbackAuthor, FeedbackWithAuthor } from './types';

/** The GitHub user who opened an issue. */
export interface GitHubIssueAuthor {
  login: string;
  avatarUrl: string | null;
}

/** The subset of a GitHub issue the board needs, already normalized server-side. */
export interface GitHubIssue {
  number: number;
  title: string;
  body: string;
  state: IssueState;
  stateReason: IssueStateReason;
  labels: string[];
  url: string;
  createdAt: string;
  closedAt: string | null;
  comments: number;
  author: GitHubIssueAuthor | null;
}

/** Who owns the card on the board: the Tappka note author, else the GitHub user. */
export interface FeedbackCardOwner {
  name: string;
  /** Raw profile picture ref (storage key or external URL), or a ready avatar URL. */
  picture: string | null;
}

/** One idea on the board, whether it mirrors an issue or only a note. */
export interface FeedbackCard {
  id: string;
  issueNumber: number | null;
  /** Present only for notes stored in Supabase; drives the delete action. */
  noteId: string | null;
  title: string;
  /** Markdown, ready for the renderer (title line, footer and quoting removed). */
  body: string;
  stage: FeedbackStage;
  isBug: boolean;
  /** Came from someone in Tappka (the form, or labelled `idea` on GitHub). */
  isCommunity: boolean;
  isMine: boolean;
  issueUrl: string | null;
  createdAt: string;
  closedAt: string | null;
  comments: number;
  author: FeedbackAuthor | null;
  owner: FeedbackCardOwner | null;
}

/** The note author is the real person (the issue was created by the token); else the GitHub user. */
function ownerOf(author: FeedbackAuthor | null, issueAuthor: GitHubIssueAuthor | null): FeedbackCardOwner | null {
  if (author) return { name: author.name, picture: author.picture };
  if (issueAuthor) return { name: issueAuthor.login, picture: issueAuthor.avatarUrl };
  return null;
}

export interface FeedbackViewer {
  profileId: string | null;
}

/** A note without a visible issue (legacy, or GitHub was unavailable). */
export function cardFromNote(
  note: FeedbackWithAuthor,
  viewer: FeedbackViewer,
  kind: FeedbackKind = 'idea',
): FeedbackCard {
  const title = buildIssueTitle(note.body);
  return {
    id: `note:${note.id}`,
    issueNumber: note.github_issue_number,
    noteId: note.id,
    title,
    body: normalizeFeedbackMarkdown(note.body, title),
    stage: note.github_issue_number !== null ? 'idea' : deriveNoteStage(note.resolved_at),
    isBug: kind === 'bug',
    isCommunity: true,
    isMine: viewer.profileId !== null && note.author_profile_id === viewer.profileId,
    issueUrl: note.github_issue_url,
    createdAt: note.created_at,
    closedAt: note.resolved_at,
    comments: 0,
    author: note.author,
    owner: note.author ? { name: note.author.name, picture: note.author.picture } : null,
  };
}

/**
 * Mirrors every non-portfolio issue and attaches what only Tappka knows: the
 * note author and whether it is the viewer's own idea. Notes whose
 * issue is missing from the list (GitHub down, pagination cap) still get a card.
 */
export function buildFeedbackCards(
  issues: readonly GitHubIssue[],
  notes: readonly FeedbackWithAuthor[],
  viewer: FeedbackViewer,
): FeedbackCard[] {
  const notesByIssue = new Map<number, FeedbackWithAuthor>();
  for (const note of notes) {
    if (note.github_issue_number !== null) notesByIssue.set(note.github_issue_number, note);
  }

  const visibleIssues = issues.filter((issue) => !issue.labels.includes(FEEDBACK_LABELS.portfolio));

  const cards: FeedbackCard[] = visibleIssues.map((issue) => {
    const note = notesByIssue.get(issue.number) ?? null;
    return {
      id: `issue:${issue.number}`,
      issueNumber: issue.number,
      noteId: note?.id ?? null,
      title: issue.title,
      // Our own issues quote the note, so prefer the clean original text.
      body: normalizeFeedbackMarkdown(note?.body ?? issue.body, issue.title),
      stage: deriveIssueStage(issue.state, issue.stateReason, issue.labels),
      isBug: issue.labels.includes(FEEDBACK_LABELS.bug),
      isCommunity: note !== null || issue.labels.includes(FEEDBACK_LABELS.idea),
      isMine: note !== null && viewer.profileId !== null && note.author_profile_id === viewer.profileId,
      issueUrl: issue.url,
      createdAt: issue.createdAt,
      closedAt: issue.closedAt,
      comments: issue.comments,
      author: note?.author ?? null,
      owner: ownerOf(note?.author ?? null, issue.author),
    };
  });

  const linkedNumbers = new Set(visibleIssues.map((issue) => issue.number));
  for (const note of notes) {
    if (note.github_issue_number !== null && linkedNumbers.has(note.github_issue_number)) continue;
    cards.push(cardFromNote(note, viewer));
  }

  return cards.sort(newestFirst);
}

export function newestFirst(a: FeedbackCard, b: FeedbackCard): number {
  return b.createdAt.localeCompare(a.createdAt);
}

export const RECENTLY_SHIPPED_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Community ideas finished in the last 30 days: proof that ideas get built. */
export function countRecentlyShipped(cards: readonly FeedbackCard[], now: Date): number {
  const since = now.getTime() - RECENTLY_SHIPPED_DAYS * DAY_MS;
  return cards.filter(
    (card) => card.isCommunity && card.stage === 'done' && card.closedAt !== null && Date.parse(card.closedAt) >= since,
  ).length;
}
