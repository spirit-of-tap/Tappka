export type FeedbackProgress = 'idea' | 'in_progress' | 'bug' | 'done' | 'unlinked';

export interface IssueStatus {
  state: 'open' | 'closed';
  labels: string[];
}

/** Structural input so pure status logic never depends on generated DB types. */
export interface FeedbackProgressInput {
  github_issue_number: number | null;
  resolved_at: string | null;
}

export const FEEDBACK_PROGRESS_LABELS: Record<FeedbackProgress, string> = {
  idea: 'Nápad',
  in_progress: 'V přípravě',
  bug: 'Chyba',
  done: 'Hotovo',
  unlinked: 'Bez issue',
};

/**
 * Tailwind classes for the status badge. Tinted surfaces pair with the
 * `-strong` text variants so the label keeps WCAG AA contrast (DESIGN.md).
 */
export const FEEDBACK_PROGRESS_BADGE_CLASSES: Record<FeedbackProgress, string> = {
  idea: 'border-transparent bg-muted text-muted-foreground',
  in_progress: 'border-transparent bg-warning/10 text-warning-strong',
  bug: 'border-transparent bg-destructive/10 text-destructive',
  done: 'border-transparent bg-success/10 text-success-strong',
  unlinked: 'border-transparent bg-muted text-muted-foreground',
};

/**
 * GitHub is the source of truth: a closed issue wins, `feature` means work has
 * started. Notes without a usable issue fall back to the pre-GitHub behaviour,
 * where `resolved_at` alone means done.
 */
export function deriveFeedbackProgress(
  feedback: FeedbackProgressInput,
  statuses: ReadonlyMap<number, IssueStatus>,
): FeedbackProgress {
  const issueNumber = feedback.github_issue_number;
  if (issueNumber === null) {
    return feedback.resolved_at ? 'done' : 'unlinked';
  }

  const status = statuses.get(issueNumber);
  if (!status) {
    return feedback.resolved_at ? 'done' : 'unlinked';
  }

  if (status.state === 'closed') return 'done';
  if (status.labels.includes('feature')) return 'in_progress';
  if (status.labels.includes('bug')) return 'bug';
  return 'idea';
}
