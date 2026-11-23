'use client';

import { useState } from 'react';
import { Archive, Inbox, MessageSquare } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger, TabsTriggerCount } from '@/components/ui/tabs';
import { Empty, EmptyMedia, EmptyHeader, EmptyTitle, EmptyDescription } from '@/components/ui/empty';
import { usePersistedState } from '@/lib/hooks/use-persisted-state';
import { cardFromNote, type FeedbackCard } from '@/lib/feedback/cards';
import { NewFeedbackForm } from './new-feedback-form';
import { FeedbackBoardCard } from './feedback-card';
import type { FeedbackWithAuthor } from '@/lib/feedback/types';

interface FeedbackBoardProps {
  initialActive: FeedbackCard[];
  initialDone: FeedbackCard[];
  isAdmin: boolean;
}

const EMPTY_ACTIVE = 'Zatím tu není žádná zpětná vazba. Buď první!';
const EMPTY_DONE = 'Zatím žádný nápad nedoputoval do cíle.';

export function FeedbackBoard({ initialActive, initialDone, isAdmin }: FeedbackBoardProps) {
  const [activeTab, setActiveTab] = usePersistedState<string>('tappka:feedback:tab', 'active');
  const [active, setActive] = useState(initialActive);
  const [done, setDone] = useState(initialDone);

  const handleCreated = (note: FeedbackWithAuthor) => {
    setActive((prev) => [cardFromNote(note), ...prev]);
  };

  const dropNote = (cards: FeedbackCard[], noteId: string): FeedbackCard[] =>
    cards.flatMap((card) => {
      if (card.noteId !== noteId) return [card];
      // The GitHub issue stays even when the note is deleted; only the
      // attribution disappears.
      return card.id.startsWith('note:') ? [] : [{ ...card, noteId: null, author: null }];
    });

  const handleDeleted = (noteId: string) => {
    setActive((prev) => dropNote(prev, noteId));
    setDone((prev) => dropNote(prev, noteId));
  };

  const renderGrid = (cards: FeedbackCard[], emptyText: string) => {
    if (cards.length === 0) {
      return (
        <Empty>
          <EmptyMedia variant="icon">
            <Inbox className="size-6" />
          </EmptyMedia>
          <EmptyHeader>
            <EmptyTitle>Žádné příspěvky</EmptyTitle>
            <EmptyDescription>{emptyText}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      );
    }
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <FeedbackBoardCard
            key={card.id}
            card={card}
            isAdmin={isAdmin}
            onDeleted={handleDeleted}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <NewFeedbackForm onCreated={handleCreated} />

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="active">
            <MessageSquare />
            Aktivní
            <TabsTriggerCount count={active.length} />
          </TabsTrigger>
          <TabsTrigger value="archived">
            <Archive />
            Hotovo
            <TabsTriggerCount count={done.length} />
          </TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="mt-4">
          {renderGrid(active, EMPTY_ACTIVE)}
        </TabsContent>
        <TabsContent value="archived" className="mt-4">
          {renderGrid(done, EMPTY_DONE)}
        </TabsContent>
      </Tabs>
    </div>
  );
}
