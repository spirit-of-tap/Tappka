'use client';

import { Bug, Lightbulb, MessageSquare } from 'lucide-react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { initials } from '@/lib/feedback/format';
import { FEEDBACK_STAGE_LABELS, FEEDBACK_STAGE_TEXT_CLASSES } from '@/lib/feedback/status';
import { getAvatarUrl } from '@/lib/storage/public-url';
import { cn } from '@/lib/utils';
import type { FeedbackCard } from '@/lib/feedback/cards';

interface FeedbackItemProps {
  card: FeedbackCard;
  onOpen: (card: FeedbackCard) => void;
}

/** One card: what it is, the title, who owns it, and where it stands. Details live in the dialog. */
export function FeedbackItem({ card, onOpen }: FeedbackItemProps) {
  const KindIcon = card.isBug ? Bug : Lightbulb;
  const showStage = card.stage !== 'idea';
  const showMeta = showStage || card.comments > 0 || card.isMine;
  const ownerPicture = card.owner ? getAvatarUrl(card.owner.picture) : null;

  return (
    <article className="relative flex items-start gap-3 rounded-2xl border bg-card px-4 py-3.5 transition-[transform,box-shadow,background-color] hover:bg-accent/50 motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-md motion-reduce:transition-none">
      <span
        className={cn(
          'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl',
          // Text on a destructive tint needs the -strong variant (DESIGN.md).
          card.isBug ? 'bg-destructive/10 text-destructive-strong' : 'bg-primary/10 text-primary',
        )}
        title={card.isBug ? 'Chyba' : 'Nápad'}
      >
        <KindIcon className="size-4" aria-hidden="true" />
        <span className="sr-only">{card.isBug ? 'Chyba' : 'Nápad'}</span>
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h3 className="text-sm leading-snug font-medium text-foreground sm:text-base">
          {/* Stretched button: the whole row opens the detail. */}
          <Button
            type="button"
            variant="link"
            onClick={() => onOpen(card)}
            className="h-auto p-0 text-left text-inherit leading-snug font-medium whitespace-normal after:absolute after:inset-0 after:content-[''] hover:no-underline focus-visible:ring-0 focus-visible:after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
          >
            {card.title}
          </Button>
        </h3>

        {showMeta && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {showStage && (
              <span className={cn('font-medium', FEEDBACK_STAGE_TEXT_CLASSES[card.stage])}>
                {FEEDBACK_STAGE_LABELS[card.stage]}
              </span>
            )}
            {card.isMine && <span>Od tebe</span>}
            {card.comments > 0 && (
              <span className="inline-flex items-center gap-1">
                <MessageSquare className="size-3.5" aria-hidden="true" />
                <span className="tabular-nums">{card.comments}</span>
                <span className="sr-only">komentářů</span>
              </span>
            )}
          </div>
        )}
      </div>

      {card.owner && (
        <Avatar size="sm" className="mt-0.5 ml-auto shrink-0" title={card.owner.name}>
          {ownerPicture && <AvatarImage src={ownerPicture} alt="" />}
          <AvatarFallback>{initials(card.owner.name)}</AvatarFallback>
          <span className="sr-only">{card.owner.name}</span>
        </Avatar>
      )}
    </article>
  );
}
