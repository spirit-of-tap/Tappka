/**
 * Where an idea is on its way into Tappka. GitHub is the source of truth; the
 * stages are derived from the issue state, its close reason, and two labels
 * the team applies on GitHub (`planned`, `in-progress`).
 */
export type FeedbackStage = 'idea' | 'planned' | 'in_progress' | 'done' | 'declined';

export type IssueState = 'open' | 'closed';

/** GitHub's `state_reason`; only `not_planned` changes what the board shows. */
export type IssueStateReason = 'completed' | 'not_planned' | 'reopened' | null;

export const FEEDBACK_LABELS = {
  idea: 'idea',
  planned: 'planned',
  inProgress: 'in-progress',
  /** Older convention: `feature` meant work had started. */
  legacyInProgress: 'feature',
  bug: 'bug',
  portfolio: 'portfolio',
} as const;

/** What the person reports: an idea or a bug. Stored only as a GitHub label. */
export type FeedbackKind = 'idea' | 'bug';

export const FEEDBACK_KIND_LABELS: Record<FeedbackKind, string> = {
  idea: FEEDBACK_LABELS.idea,
  bug: FEEDBACK_LABELS.bug,
};

export function isFeedbackKind(value: unknown): value is FeedbackKind {
  return value === 'idea' || value === 'bug';
}

/** The happy path shown as a progress track; `declined` sits outside it. */
export const FEEDBACK_STAGE_TRACK = ['idea', 'planned', 'in_progress', 'done'] as const satisfies readonly FeedbackStage[];

export const FEEDBACK_STAGE_LABELS: Record<FeedbackStage, string> = {
  idea: 'Nápad',
  planned: 'Plánujeme',
  in_progress: 'Pracujeme na tom',
  done: 'Hotovo',
  declined: 'Nebude',
};

/**
 * Tinted badge classes. Tinted surfaces pair with the `-strong` text variants
 * so the label keeps WCAG AA contrast (DESIGN.md).
 */
export const FEEDBACK_STAGE_BADGE_CLASSES: Record<FeedbackStage, string> = {
  idea: 'border-transparent bg-muted text-muted-foreground',
  planned: 'border-transparent bg-chart-3/10 text-chart-3-strong',
  in_progress: 'border-transparent bg-warning/10 text-warning-strong',
  done: 'border-transparent bg-success/10 text-success-strong',
  declined: 'border-transparent bg-muted text-muted-foreground line-through decoration-1',
};

/** Text colour for the stage word in the list (plain background). */
export const FEEDBACK_STAGE_TEXT_CLASSES: Record<FeedbackStage, string> = {
  idea: 'text-muted-foreground',
  planned: 'text-chart-3-strong',
  in_progress: 'text-warning-strong',
  done: 'text-success-strong',
  declined: 'text-muted-foreground',
};

/** Solid fill for the active dot of the progress track. */
export const FEEDBACK_STAGE_DOT_CLASSES: Record<FeedbackStage, string> = {
  idea: 'bg-muted-foreground',
  planned: 'bg-chart-3',
  in_progress: 'bg-warning',
  done: 'bg-success',
  declined: 'bg-muted-foreground',
};

export function deriveIssueStage(
  state: IssueState,
  stateReason: IssueStateReason,
  labels: readonly string[],
): FeedbackStage {
  if (state === 'closed') return stateReason === 'not_planned' ? 'declined' : 'done';
  if (labels.includes(FEEDBACK_LABELS.inProgress) || labels.includes(FEEDBACK_LABELS.legacyInProgress)) {
    return 'in_progress';
  }
  if (labels.includes(FEEDBACK_LABELS.planned)) return 'planned';
  return 'idea';
}

/** Notes that never got an issue keep the pre-GitHub `resolved_at` meaning. */
export function deriveNoteStage(resolvedAt: string | null): FeedbackStage {
  return resolvedAt ? 'done' : 'idea';
}

/** Position on the track; `declined` returns -1. */
export function stageIndex(stage: FeedbackStage): number {
  return (FEEDBACK_STAGE_TRACK as readonly FeedbackStage[]).indexOf(stage);
}
