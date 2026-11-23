import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getCurrentUserProfile } from '@/lib/auth-helpers';
import { listFeedback } from '@/lib/feedback/queries';
import { listGitHubIssues } from '@/lib/github/issues';
import { buildFeedbackCards } from '@/lib/feedback/cards';
import { FeedbackBoard } from '@/components/feedback/feedback-board';
import { PageShell } from '@/components/ui/page-shell';

export default async function ZpetnaVazbaPage() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const user = claimsData?.claims?.sub ? { id: claimsData.claims.sub } : null;
  if (!user) redirect('/auth/login');

  const profile = await getCurrentUserProfile(supabase, { user });
  const isAdmin = profile?.role === 'admin';

  const [issues, notes] = await Promise.all([listGitHubIssues(), listFeedback(supabase)]);
  const { active, done } = buildFeedbackCards(issues, notes);

  return (
    <PageShell size="wide">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Zpětná vazba</h1>
        <p className="text-sm text-muted-foreground">
          Napiš nám, co máš na srdci. Poznámka se zveřejní jako issue na GitHubu a tady uvidíš,
          jak si všechny nápady vedou.
        </p>
      </div>

      <FeedbackBoard initialActive={active} initialDone={done} isAdmin={isAdmin} />
    </PageShell>
  );
}
