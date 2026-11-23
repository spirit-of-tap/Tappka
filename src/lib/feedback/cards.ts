import {
  deriveIssueProgress,
  deriveNoteProgress,
  type FeedbackProgress,
  type IssueState,
} from './status';
import { buildIssueTitle } from './title';
import type { FeedbackAuthor, FeedbackWithAuthor } from './types';

/** The subset of a GitHub issue the board needs, already normalized server-side. */
export interface GitHubIssue {
  number: number;
  title: string;
  body: string;
  state: IssueState;
  labels: string[];
  url: string;
  createdAt: string;
  comments: number;
}

/** One card on the feedback board, whether it mirrors an issue or only a note. */
export interface FeedbackCard {
  id: string;
  /** Present only for notes stored in Supabase; drives the delete action. */
  noteId: string | null;
  title: string;
  body: string;
  progress: FeedbackProgress;
  issueUrl: string | null;
  createdAt: string;
  comments: number;
  author: FeedbackAuthor | null;
}

export interface FeedbackCardGroups {
  active: FeedbackCard[];
  done: FeedbackCard[];
}

function newestFirst(a: FeedbackCard, b: FeedbackCard): number {
  return b.createdAt.localeCompare(a.createdAt);
}

/** A note without an issue (legacy, or GitHub was unavailable when it was posted). */
export function cardFromNote(note: FeedbackWithAuthor): FeedbackCard {
  return {
    id: `note:${note.id}`,
    noteId: note.id,
    title: buildIssueTitle(note.body),
    body: note.body,
    progress:
      note.github_issue_number !== null ? 'idea' : deriveNoteProgress(note.resolved_at),
    issueUrl: note.github_issue_url,
    createdAt: note.created_at,
    comments: 0,
    author: note.author,
  };
}

/**
 * Mirrors every issue in the repository and attaches the note author when the
 * issue came from the feedback form. Notes whose issue is missing from the list
 * (no token, GitHub down, pagination cap) still get a card of their own.
 */
export function buildFeedbackCards(
  issues: readonly GitHubIssue[],
  notes: readonly FeedbackWithAuthor[],
): FeedbackCardGroups {
  const notesByIssue = new Map<number, FeedbackWithAuthor>();
  for (const note of notes) {
    if (note.github_issue_number !== null) {
      notesByIssue.set(note.github_issue_number, note);
    }
  }

  const cards: FeedbackCard[] = issues.map((issue) => {
    const note = notesByIssue.get(issue.number) ?? null;
    return {
      id: `issue:${issue.number}`,
      noteId: note?.id ?? null,
      title: issue.title,
      // Our own issues repeat the note as a block quote, so prefer the clean
      // original text when we have it.
      body: note?.body ?? issue.body,
      progress: deriveIssueProgress(issue.state, issue.labels),
      issueUrl: issue.url,
      createdAt: issue.createdAt,
      comments: issue.comments,
      author: note?.author ?? null,
    };
  });

  const linkedNumbers = new Set(issues.map((issue) => issue.number));
  for (const note of notes) {
    if (note.github_issue_number !== null && linkedNumbers.has(note.github_issue_number)) {
      continue;
    }
    cards.push(cardFromNote(note));
  }

  return {
    active: cards.filter((card) => card.progress !== 'done').sort(newestFirst),
    done: cards.filter((card) => card.progress === 'done').sort(newestFirst),
  };
}
