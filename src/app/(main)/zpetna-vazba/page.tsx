import { redirect } from 'next/navigation';
import { ExternalLink, MessageSquarePlus } from 'lucide-react';

import { createClient } from '@/lib/supabase/server';
import { getCurrentUserProfile } from '@/lib/auth-helpers';
import { listFeedback } from '@/lib/feedback/queries';
import { listGitHubIssues } from '@/lib/github/issues';
import { buildFeedbackCards } from '@/lib/feedback/cards';
import { FeedbackBoard } from '@/components/feedback/feedback-board';
import { PageHeader } from '@/components/ui/page-header';
import { PageShell } from '@/components/ui/page-shell';
import { Button } from '@/components/ui/button';

const GITHUB_ISSUES_URL = 'https://github.com/spirit-of-tap/Tappka/issues';

export default async function ZpetnaVazbaPage() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const user = claimsData?.claims?.sub ? { id: claimsData.claims.sub } : null;
  if (!user) redirect('/auth/login');

  const profile = await getCurrentUserProfile(supabase, { user });
  const viewerProfileId = profile?.id ?? null;

  const [issues, notes] = await Promise.all([listGitHubIssues(), listFeedback(supabase)]);
  const cards = buildFeedbackCards(issues, notes, { profileId: viewerProfileId });

  return (
    <PageShell size="medium">
      <PageHeader
        title="Zpětná vazba"
        description="Napiš, co ti v Tappce chybí nebo nefunguje, a sleduj, jak se to řeší"
        icon={
          <span className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <MessageSquarePlus className="size-6" aria-hidden="true" />
          </span>
        }
        action={
          <Button asChild variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
            <a href={GITHUB_ISSUES_URL} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="size-3.5" />
              GitHub
            </a>
          </Button>
        }
      />

      <FeedbackBoard
        initialCards={cards}
        viewerProfileId={viewerProfileId}
        isAdmin={profile?.role === 'admin'}
        nowIso={new Date().toISOString()}
      />
    </PageShell>
  );
}
