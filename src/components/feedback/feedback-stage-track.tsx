import { Ban } from 'lucide-react';

import {
  FEEDBACK_STAGE_DOT_CLASSES,
  FEEDBACK_STAGE_LABELS,
  FEEDBACK_STAGE_TRACK,
  stageIndex,
  type FeedbackStage,
} from '@/lib/feedback/status';
import { cn } from '@/lib/utils';

interface FeedbackStageTrackProps {
  stage: FeedbackStage;
  /** `full` labels every step (detail view); `compact` labels only the current one. */
  variant?: 'compact' | 'full';
  className?: string;
}

/**
 * The journey of one idea: Nápad → Plánujeme → Pracujeme → Hotovo. Filled
 * segments show how far it got; a declined idea shows its own state instead.
 */
export function FeedbackStageTrack({ stage, variant = 'compact', className }: FeedbackStageTrackProps) {
  if (stage === 'declined') {
    return (
      <span className={cn('inline-flex items-center gap-1.5 text-xs text-muted-foreground', className)}>
        <Ban className="size-3.5" aria-hidden="true" />
        {FEEDBACK_STAGE_LABELS.declined}
      </span>
    );
  }

  const current = stageIndex(stage);
  const label = `Stav: ${FEEDBACK_STAGE_LABELS[stage]} (krok ${current + 1} ze ${FEEDBACK_STAGE_TRACK.length})`;

  if (variant === 'full') {
    return (
      <ol className={cn('grid grid-cols-4 gap-1.5', className)} aria-label={label}>
        {FEEDBACK_STAGE_TRACK.map((step, index) => {
          const reached = index <= current;
          return (
            <li key={step} className="flex flex-col gap-1.5" aria-current={index === current ? 'step' : undefined}>
              <span
                className={cn(
                  'h-1.5 rounded-full',
                  reached ? cn(FEEDBACK_STAGE_DOT_CLASSES[stage], 'motion-safe:animate-bar-grow') : 'bg-muted',
                )}
              />
              <span
                className={cn(
                  'text-xs leading-tight',
                  index === current ? 'font-semibold text-foreground' : 'text-muted-foreground',
                )}
              >
                {FEEDBACK_STAGE_LABELS[step]}
              </span>
            </li>
          );
        })}
      </ol>
    );
  }

  return (
    <span className={cn('inline-flex items-center gap-2', className)} role="img" aria-label={label}>
      <span className="flex items-center gap-0.5" aria-hidden="true">
        {FEEDBACK_STAGE_TRACK.map((step, index) => (
          <span
            key={step}
            className={cn(
              'h-1.5 w-4 rounded-full first:rounded-l-full',
              index <= current ? FEEDBACK_STAGE_DOT_CLASSES[stage] : 'bg-muted',
            )}
          />
        ))}
      </span>
      <span className="text-xs font-medium text-foreground" aria-hidden="true">
        {FEEDBACK_STAGE_LABELS[stage]}
      </span>
    </span>
  );
}
