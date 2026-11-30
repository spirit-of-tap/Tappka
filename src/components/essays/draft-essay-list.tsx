import Link from 'next/link';
import { ArrowRight, PenLine } from 'lucide-react';

import type { EssayWithDetails } from '@/lib/essays/types';

interface DraftEssayListProps {
  drafts: EssayWithDetails[];
}

export function DraftEssayList({ drafts }: DraftEssayListProps) {
  if (drafts.length === 0) return null;

  return (
    <section
      aria-labelledby="draft-essays-heading"
      className="rounded-lg border border-dashed border-border/80 bg-muted/20 px-3 py-2"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border/40 pb-1.5">
        <h3 id="draft-essays-heading" className="flex items-center gap-1.5 text-xs font-semibold">
          <PenLine className="size-3.5 text-primary" aria-hidden />
          Koncepty ({drafts.length})
        </h3>
        <span className="text-[11px] text-muted-foreground">Vidíš jen ty</span>
      </div>

      <ul className="divide-y divide-border/30">
        {drafts.map((draft) => (
          <li key={draft.id}>
            <Link
              href={`/cteni/eseje/${draft.id}/upravit`}
              className="group focus-ring -mx-1.5 flex items-center justify-between gap-3 rounded-md px-1.5 py-2 transition-colors hover:bg-muted/50"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate text-sm font-medium transition-colors group-hover:text-primary">
                  {draft.title.trim() ? draft.title : 'Bez názvu'}
                </span>
                {draft.book && (
                  <span className="hidden truncate text-xs text-muted-foreground sm:inline">
                    · {draft.book.title_cs}
                  </span>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                <span className="hidden text-[11px] sm:inline">
                  upraveno{' '}
                  {new Date(draft.updated_at).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'short' })}
                </span>
                <span className="flex items-center gap-0.5 font-medium text-primary">
                  Dokončit
                  <ArrowRight className="size-3 motion-safe:transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
