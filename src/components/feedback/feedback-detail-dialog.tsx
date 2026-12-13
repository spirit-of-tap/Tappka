'use client';

import { useEffect, useState } from 'react';
import { ExternalLink, MessagesSquare, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/responsive-dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/responsive-alert-dialog';
import { normalizeFeedbackMarkdown } from '@/lib/feedback/content';
import { formatDateCz, formatRelativeCz, initials } from '@/lib/feedback/format';
import { getAvatarUrl } from '@/lib/storage/public-url';
import { cn } from '@/lib/utils';
import type { FeedbackCard } from '@/lib/feedback/cards';
import type { GitHubIssueComment } from '@/lib/github/issues';

import { FeedbackMarkdown } from './feedback-markdown';
import { FeedbackStageTrack } from './feedback-stage-track';

interface FeedbackDetailDialogProps {
  card: FeedbackCard | null;
  canDelete: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted: (card: FeedbackCard) => void;
}

type CommentsState =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'ready'; comments: GitHubIssueComment[] };

function CommentItem({ comment }: { comment: GitHubIssueComment }) {
  const body = normalizeFeedbackMarkdown(comment.body);
  return (
    <li
      className={cn(
        'flex flex-col gap-2 rounded-xl border p-3',
        comment.isTeam ? 'border-primary/30 bg-primary/5' : 'bg-card',
      )}
    >
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <Avatar size="sm">
          {comment.avatarUrl && <AvatarImage src={comment.avatarUrl} alt="" />}
          <AvatarFallback>{initials(comment.author)}</AvatarFallback>
        </Avatar>
        <span className="font-medium text-foreground">{comment.author}</span>
        {comment.isTeam && <Badge>Tým Tappky</Badge>}
        <time dateTime={comment.createdAt} suppressHydrationWarning className="text-muted-foreground">
          {formatRelativeCz(comment.createdAt)}
        </time>
      </div>
      {body && <FeedbackMarkdown>{body}</FeedbackMarkdown>}
    </li>
  );
}

function Discussion({ card }: { card: FeedbackCard }) {
  const [state, setState] = useState<CommentsState>({ status: 'loading' });
  const issueNumber = card.issueNumber;

  useEffect(() => {
    if (issueNumber === null) return;
    // Starts in `loading`; the parent remounts this per card via `key`.
    const controller = new AbortController();
    fetch(`/api/feedback/issues/${issueNumber}/comments`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const { data } = (await res.json()) as { data: GitHubIssueComment[] };
        setState({ status: 'ready', comments: data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: 'failed' });
      });
    return () => controller.abort();
  }, [issueNumber]);

  if (issueNumber === null) {
    return (
      <p className="text-sm text-muted-foreground">
        Tenhle nápad vznikl ještě před propojením s GitHubem, diskuse k němu není.
      </p>
    );
  }

  if (state.status === 'loading') {
    return (
      <div className="flex flex-col gap-2" aria-busy="true" aria-label="Načítám diskusi">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-4/5" />
      </div>
    );
  }

  if (state.status === 'failed') {
    return <p className="text-sm text-muted-foreground">Diskusi teď nejde načíst. Zkus to za chvíli nebo ji otevři na GitHubu.</p>;
  }

  if (state.comments.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Zatím bez komentářů. Až se k nápadu tým vyjádří, uvidíš to tady.
      </p>
    );
  }

  return (
    <ol className="flex flex-col gap-2">
      {state.comments.map((comment) => (
        <CommentItem key={comment.id} comment={comment} />
      ))}
    </ol>
  );
}

function DeleteNoteButton({ card, onDeleted }: { card: FeedbackCard; onDeleted: (card: FeedbackCard) => void }) {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!card.noteId) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/feedback/${card.noteId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      onDeleted(card);
      toast.success('Poznámka je smazaná.');
    } catch {
      toast.error('Poznámku se nepodařilo smazat.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-1.5 text-destructive" disabled={isDeleting}>
          {isDeleting ? <Spinner className="size-3.5" /> : <Trash2 className="size-3.5" />}
          Smazat poznámku
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Smazat poznámku?</AlertDialogTitle>
          <AlertDialogDescription>
            {card.issueUrl
              ? 'Zmizí jméno autora:ky u nápadu. Issue na GitHubu i jeho diskuse zůstanou.'
              : 'Nápad z Tappky zmizí natrvalo.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Zrušit</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={handleDelete}>
            Smazat
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function FeedbackDetailDialog({
  card,
  canDelete,
  onOpenChange,
  onDeleted,
}: FeedbackDetailDialogProps) {
  const ownerPicture = card?.owner ? getAvatarUrl(card.owner.picture) : null;
  return (
    <Dialog open={card !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        {card && (
          <div className="flex flex-col gap-5">
            <DialogHeader className="gap-3 text-left">
              <div className="flex items-start gap-3">
                {card.owner && (
                  <Avatar className="mt-1 shrink-0">
                    {ownerPicture && <AvatarImage src={ownerPicture} alt="" />}
                    <AvatarFallback>{initials(card.owner.name)}</AvatarFallback>
                  </Avatar>
                )}
                <div className="flex min-w-0 flex-col gap-1">
                  <DialogTitle className="font-heading text-lg leading-snug">{card.title}</DialogTitle>
                  <DialogDescription className="text-xs">
                    {card.owner
                      ? `${card.owner.name}, ${formatDateCz(card.createdAt)}`
                      : `${card.isCommunity ? 'Z komunity' : 'Od týmu'}, ${formatDateCz(card.createdAt)}`}
                  </DialogDescription>
                </div>
              </div>
              <FeedbackStageTrack stage={card.stage} variant="full" />
            </DialogHeader>

            {card.body && <FeedbackMarkdown>{card.body}</FeedbackMarkdown>}

            <section aria-labelledby="feedback-discussion" className="flex flex-col gap-3">
              <h3 id="feedback-discussion" className="flex items-center gap-2 font-heading text-sm font-bold">
                <MessagesSquare className="size-4 text-muted-foreground" aria-hidden="true" />
                Diskuse
              </h3>
              <Discussion key={card.id} card={card} />
            </section>

            <div className="flex flex-wrap items-center gap-2 border-t pt-4">
              {card.issueUrl && (
                <Button asChild variant="outline" size="sm" className="gap-1.5">
                  <a href={card.issueUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="size-3.5" />
                    Otevřít na GitHubu
                  </a>
                </Button>
              )}
              {canDelete && card.noteId && (
                <div className="ml-auto">
                  <DeleteNoteButton card={card} onDeleted={onDeleted} />
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
