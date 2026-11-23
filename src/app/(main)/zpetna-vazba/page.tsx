import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getCurrentUserProfile } from '@/lib/auth-helpers';
import { listFeedback } from '@/lib/feedback/queries';
import { listIssueStatuses } from '@/lib/github/issues';
import { deriveFeedbackProgress, type FeedbackProgress } from '@/lib/feedback/status';
import { FeedbackBoard } from '@/components/feedback/feedback-board';
import { PageShell } from '@/components/ui/page-shell';

export default async function ZpetnaVazbaPage() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const user = claimsData?.claims?.sub ? { id: claimsData.claims.sub } : null;
  if (!user) redirect('/auth/login');

  const profile = await getCurrentUserProfile(supabase, { user });
  const isAdmin = profile?.role === 'admin';

  const [notes, statuses] = await Promise.all([listFeedback(supabase), listIssueStatuses()]);

  const active: typeof notes = [];
  const archived: typeof notes = [];
  const progressById: Record<string, FeedbackProgress> = {};

  for (const note of notes) {
    const progress = deriveFeedbackProgress(note, statuses);
    progressById[note.id] = progress;
    if (progress === 'done') {
      archived.push(note);
    } else {
      active.push(note);
    }
  }

  return (
    <PageShell size="wide">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Zpětná vazba</h1>
        <p className="text-sm text-muted-foreground">
          Napiš nám, co máš na srdci. Každá poznámka se zveřejní jako issue na GitHubu a tady
          uvidíš, jak si vede.
        </p>
      </div>

      <FeedbackBoard
        initialActive={active}
        initialArchived={archived}
        initialProgress={progressById}
        isAdmin={isAdmin}
      />
    </PageShell>
  );
}
