export type FeedbackProgress = 'idea' | 'in_progress' | 'bug' | 'done' | 'unlinked';

export type IssueState = 'open' | 'closed';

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
 * started, `bug` marks a fix.
 */
export function deriveIssueProgress(
  state: IssueState,
  labels: readonly string[],
): FeedbackProgress {
  if (state === 'closed') return 'done';
  if (labels.includes('feature')) return 'in_progress';
  if (labels.includes('bug')) return 'bug';
  return 'idea';
}

/** Notes that never got an issue keep the pre-GitHub `resolved_at` meaning. */
export function deriveNoteProgress(resolvedAt: string | null): FeedbackProgress {
  return resolvedAt ? 'done' : 'unlinked';
}
