'use client';

import { useState } from 'react';
import { ExternalLink, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { ROLE_LABELS, ROLE_COLORS } from '@/lib/komunita/types';
import {
  FEEDBACK_PROGRESS_BADGE_CLASSES,
  FEEDBACK_PROGRESS_LABELS,
  type FeedbackProgress,
} from '@/lib/feedback/status';
import { cn } from '@/lib/utils';
import type { FeedbackWithAuthor } from '@/lib/feedback/types';

interface FeedbackNoteCardProps {
  feedback: FeedbackWithAuthor;
  progress: FeedbackProgress;
  isAdmin: boolean;
  onDeleted: (id: string) => void;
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

export function FeedbackNoteCard({ feedback, progress, isAdmin, onDeleted }: FeedbackNoteCardProps) {
  const [isSaving, setIsSaving] = useState(false);

  const handleDelete = async () => {
    setIsSaving(true);
    try {
      const res = await fetch(`/api/feedback/${feedback.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      onDeleted(feedback.id);
    } catch {
      toast.error('Nepodařilo se smazat příspěvek.');
    } finally {
      setIsSaving(false);
    }
  };

  const role = feedback.author?.role;

  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-lg border border-l-4 border-l-warning bg-card p-4 shadow-sm transition-transform',
        tiltFor(feedback.id),
      )}
    >
      <p className="whitespace-pre-wrap text-sm text-foreground">{feedback.body}</p>

      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Badge
          variant="secondary"
          className={cn('px-1.5 py-0 text-[10px]', FEEDBACK_PROGRESS_BADGE_CLASSES[progress])}
        >
          {FEEDBACK_PROGRESS_LABELS[progress]}
        </Badge>
        <span className="font-medium text-foreground">{feedback.author?.name ?? 'Neznámý:á'}</span>
        {role && (
          <Badge variant="secondary" className={cn('px-1.5 py-0 text-[10px]', ROLE_COLORS[role])}>
            {ROLE_LABELS[role]}
          </Badge>
        )}
        <span>· {formatDate(feedback.created_at)}</span>
      </div>

      <div className="flex flex-wrap gap-2">
        {feedback.github_issue_url && (
          <Button asChild size="sm" variant="outline" className="gap-1">
            <a href={feedback.github_issue_url} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="size-3" />
              Otevřít na GitHubu
            </a>
          </Button>
        )}
        {isAdmin && (
          <Button size="sm" variant="ghost" onClick={handleDelete} disabled={isSaving} className="gap-1 text-destructive">
            {isSaving ? <Spinner className="size-3" /> : <Trash2 className="size-3" />}
            Smazat
          </Button>
        )}
      </div>
    </div>
  );
}
