'use client';

import { useState } from 'react';
import { Archive, Inbox, MessageSquare } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger, TabsTriggerCount } from '@/components/ui/tabs';
import { Empty, EmptyMedia, EmptyHeader, EmptyTitle, EmptyDescription } from '@/components/ui/empty';
import { usePersistedState } from '@/lib/hooks/use-persisted-state';
import { NewFeedbackForm } from './new-feedback-form';
import { FeedbackNoteCard } from './feedback-note-card';
import type { FeedbackProgress } from '@/lib/feedback/status';
import type { FeedbackWithAuthor } from '@/lib/feedback/types';

interface FeedbackBoardProps {
  initialActive: FeedbackWithAuthor[];
  initialArchived: FeedbackWithAuthor[];
  initialProgress: Record<string, FeedbackProgress>;
  isAdmin: boolean;
}

const EMPTY_ACTIVE = 'Zatím tu není žádná zpětná vazba. Buď první!';
const EMPTY_ARCHIVED = 'Zatím žádný nápad nedoputoval do cíle.';

export function FeedbackBoard({
  initialActive,
  initialArchived,
  initialProgress,
  isAdmin,
}: FeedbackBoardProps) {
  const [activeTab, setActiveTab] = usePersistedState<string>('tappka:feedback:tab', 'active');
  const [active, setActive] = useState(initialActive);
  const [archived, setArchived] = useState(initialArchived);
  const [progressById, setProgressById] = useState(initialProgress);

  const handleCreated = (feedback: FeedbackWithAuthor) => {
    setActive((prev) => [feedback, ...prev]);
    setProgressById((prev) => ({
      ...prev,
      [feedback.id]: feedback.github_issue_number === null ? 'unlinked' : 'idea',
    }));
  };

  const handleDeleted = (id: string) => {
    setActive((prev) => prev.filter((f) => f.id !== id));
    setArchived((prev) => prev.filter((f) => f.id !== id));
  };

  const renderGrid = (notes: FeedbackWithAuthor[], emptyText: string) => {
    if (notes.length === 0) {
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
        {notes.map((f) => (
          <FeedbackNoteCard
            key={f.id}
            feedback={f}
            progress={progressById[f.id] ?? 'unlinked'}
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
            <TabsTriggerCount count={archived.length} />
          </TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="mt-4">
          {renderGrid(active, EMPTY_ACTIVE)}
        </TabsContent>
        <TabsContent value="archived" className="mt-4">
          {renderGrid(archived, EMPTY_ARCHIVED)}
        </TabsContent>
      </Tabs>
    </div>
  );
}
