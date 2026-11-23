'use client';

import { useState } from 'react';
import { ExternalLink, MessageSquare, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { ROLE_LABELS, ROLE_COLORS } from '@/lib/komunita/types';
import {
  FEEDBACK_PROGRESS_BADGE_CLASSES,
  FEEDBACK_PROGRESS_LABELS,
} from '@/lib/feedback/status';
import { cn } from '@/lib/utils';
import type { FeedbackCard } from '@/lib/feedback/cards';

interface FeedbackBoardCardProps {
  card: FeedbackCard;
  isAdmin: boolean;
  onDeleted: (noteId: string) => void;
}

// Deterministic slight tilt so cards feel like sticky notes without hydration mismatch.
const TILTS = ['-rotate-1', 'rotate-1', '-rotate-2', 'rotate-2', 'rotate-0'] as const;
function tiltFor(id: string): string {
  const sum = [...id].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return TILTS[sum % TILTS.length];
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function FeedbackBoardCard({ card, isAdmin, onDeleted }: FeedbackBoardCardProps) {
  const [isSaving, setIsSaving] = useState(false);
  const role = card.author?.role;

  const handleDelete = async () => {
    if (!card.noteId) return;
    setIsSaving(true);
    try {
      const res = await fetch(`/api/feedback/${card.noteId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      onDeleted(card.noteId);
    } catch {
      toast.error('Nepodařilo se smazat příspěvek.');
    } finally {
      setIsSaving(false);
    }
  };

  const showBody = card.body.trim().length > 0 && card.body.trim() !== card.title.trim();

  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-lg border border-l-4 border-l-warning bg-card p-4 shadow-sm transition-transform',
        tiltFor(card.id),
      )}
    >
      <h3 className="text-sm font-semibold text-foreground">{card.title}</h3>
      {showBody && (
        <p className="line-clamp-3 whitespace-pre-wrap text-sm text-muted-foreground">{card.body}</p>
      )}

      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Badge
          variant="secondary"
          className={cn('px-1.5 py-0 text-[10px]', FEEDBACK_PROGRESS_BADGE_CLASSES[card.progress])}
        >
          {FEEDBACK_PROGRESS_LABELS[card.progress]}
        </Badge>
        {card.author && (
          <>
            <span className="font-medium text-foreground">{card.author.name}</span>
            {role && (
              <Badge variant="secondary" className={cn('px-1.5 py-0 text-[10px]', ROLE_COLORS[role])}>
                {ROLE_LABELS[role]}
              </Badge>
            )}
          </>
        )}
        <span>· {formatDate(card.createdAt)}</span>
        {card.comments > 0 && (
          <span
            className="inline-flex items-center gap-0.5"
            title={`${card.comments} komentářů na GitHubu`}
          >
            <MessageSquare className="size-3" aria-hidden="true" />
            {card.comments}
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {card.issueUrl && (
          <Button asChild size="sm" variant="outline" className="gap-1">
            <a href={card.issueUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="size-3" />
              Otevřít na GitHubu
            </a>
          </Button>
        )}
        {isAdmin && card.noteId && (
          <Button
            size="sm"
            variant="ghost"
            onClick={handleDelete}
            disabled={isSaving}
            className="gap-1 text-destructive"
          >
            {isSaving ? <Spinner className="size-3" /> : <Trash2 className="size-3" />}
            Smazat
          </Button>
        )}
      </div>
    </div>
  );
}
