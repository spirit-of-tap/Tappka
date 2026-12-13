'use client';

import { useMemo, useState } from 'react';
import { Inbox } from 'lucide-react';

import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Tabs, TabsList, TabsTrigger, TabsTriggerCount } from '@/components/ui/tabs';
import {
  cardFromNote,
  countRecentlyShipped,
  newestFirst,
  RECENTLY_SHIPPED_DAYS,
  type FeedbackCard,
} from '@/lib/feedback/cards';
import { pluralizeCz } from '@/lib/utils/pluralize-cz';
import type { FeedbackKind } from '@/lib/feedback/status';
import type { FeedbackWithAuthor } from '@/lib/feedback/types';

import { FeedbackComposer } from './feedback-composer';
import { FeedbackDetailDialog } from './feedback-detail-dialog';
import { FeedbackItem } from './feedback-item';

interface FeedbackBoardProps {
  initialCards: FeedbackCard[];
  viewerProfileId: string | null;
  isAdmin: boolean;
  /** Server render time, so the "last 30 days" line matches on hydration. */
  nowIso: string;
}

type View = 'open' | 'done' | 'mine';

const VIEW_LABELS: Record<View, string> = {
  open: 'Otevřené',
  done: 'Hotovo',
  mine: 'Moje',
};

const VIEW_EMPTY: Record<View, string> = {
  open: 'Nic otevřeného. Napiš první nápad.',
  done: 'Zatím nic nedorazilo do cíle.',
  mine: 'Zatím jsi nic nenapsal:a.',
};

/** Stagger for the card rise-in, capped so long boards don't wait. */
const RISE_STAGGER_MS = 50;
const RISE_STAGGER_MAX = 10;

function isClosed(card: FeedbackCard): boolean {
  return card.stage === 'done' || card.stage === 'declined';
}

function recentlyClosedFirst(a: FeedbackCard, b: FeedbackCard): number {
  return (b.closedAt ?? b.createdAt).localeCompare(a.closedAt ?? a.createdAt);
}

function cardsFor(cards: readonly FeedbackCard[], view: View): FeedbackCard[] {
  if (view === 'open') return cards.filter((card) => !isClosed(card)).sort(newestFirst);
  if (view === 'done') return cards.filter(isClosed).sort(recentlyClosedFirst);
  return cards.filter((card) => card.isMine).sort(newestFirst);
}

export function FeedbackBoard({ initialCards, viewerProfileId, isAdmin, nowIso }: FeedbackBoardProps) {
  const [cards, setCards] = useState(initialCards);
  const [view, setView] = useState<View>('open');
  const [openId, setOpenId] = useState<string | null>(null);

  const shippedRecently = useMemo(() => countRecentlyShipped(cards, new Date(nowIso)), [cards, nowIso]);
  const views = useMemo(
    () => ({ open: cardsFor(cards, 'open'), done: cardsFor(cards, 'done'), mine: cardsFor(cards, 'mine') }),
    [cards],
  );
  const visible = views[view];
  const openCard = cards.find((card) => card.id === openId) ?? null;

  const handleCreated = (note: FeedbackWithAuthor, kind: FeedbackKind) => {
    setCards((prev) => [cardFromNote(note, { profileId: viewerProfileId }, kind), ...prev]);
    setView('mine');
  };

  const handleDeleted = (deleted: FeedbackCard) => {
    setOpenId(null);
    setCards((prev) =>
      prev.flatMap((card) => {
        if (card.id !== deleted.id) return [card];
        // The GitHub issue stays; only the attribution disappears.
        return card.id.startsWith('note:') ? [] : [{ ...card, noteId: null, author: null, owner: null, isMine: false }];
      }),
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <FeedbackComposer onCreated={handleCreated} />

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <Tabs value={view} onValueChange={(value) => setView(value as View)}>
            <TabsList>
              {(Object.keys(VIEW_LABELS) as View[]).map((key) => (
                <TabsTrigger key={key} value={key} className="gap-1.5">
                  {VIEW_LABELS[key]}
                  <TabsTriggerCount count={views[key].length} />
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          {shippedRecently > 0 && (
            <p className="pb-1 text-xs text-muted-foreground">
              Za {RECENTLY_SHIPPED_DAYS} dní hotovo{' '}
              <span className="font-medium text-success-strong">
                {shippedRecently} {pluralizeCz(shippedRecently, ['nápad', 'nápady', 'nápadů'])}
              </span>{' '}
              od vás
            </p>
          )}
        </div>

        {visible.length === 0 ? (
          <Empty className="py-10">
            <EmptyMedia variant="icon">
              <Inbox className="size-5" />
            </EmptyMedia>
            <EmptyHeader>
              <EmptyTitle className="text-sm">Tady je zatím prázdno</EmptyTitle>
              <EmptyDescription className="text-xs">{VIEW_EMPTY[view]}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="flex flex-col gap-2" aria-label="Seznam nápadů">
            {visible.map((card, index) => (
              <li
                key={card.id}
                className="motion-safe:animate-rise"
                style={{ animationDelay: `${Math.min(index, RISE_STAGGER_MAX) * RISE_STAGGER_MS}ms` }}
              >
                <FeedbackItem card={card} onOpen={(target) => setOpenId(target.id)} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <FeedbackDetailDialog
        card={openCard}
        canDelete={isAdmin || openCard?.isMine === true}
        onOpenChange={(open) => !open && setOpenId(null)}
        onDeleted={handleDeleted}
      />
    </div>
  );
}
