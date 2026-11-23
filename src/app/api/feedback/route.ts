import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCurrentUserProfile } from '@/lib/auth-helpers';
import { createFeedbackIssue } from '@/lib/github/issues';
import { serverLogger } from "@/lib/server-logger";

const MAX_BODY_LENGTH = 4000;
/** Issues are public and permanent, so one author cannot flood the repo. */
const MAX_FEEDBACK_PER_DAY = 10;
const FEEDBACK_RATE_WINDOW_MS = 24 * 60 * 60 * 1000;

const AUTHOR_SELECT = `*, author:profiles!author_profile_id(id, name, picture, role)`;

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const user = claimsData?.claims?.sub ? { id: claimsData.claims.sub } : null;
    if (!user) return NextResponse.json({ error: 'Neautorizováno' }, { status: 401 });

    const profile = await getCurrentUserProfile(supabase, { user });
    if (!profile) return NextResponse.json({ error: 'Profil nenalezen' }, { status: 403 });

    const since = new Date(Date.now() - FEEDBACK_RATE_WINDOW_MS).toISOString();
    const { count } = await supabase
      .from('feedback')
      .select('id', { count: 'exact', head: true })
      .eq('author_profile_id', profile.id)
      .gte('created_at', since);
    if ((count ?? 0) >= MAX_FEEDBACK_PER_DAY) {
      return NextResponse.json(
        { error: 'Za posledních 24 hodin přišlo z tvého účtu příliš mnoho zpětné vazby. Zkus to později.' },
        { status: 429 },
      );
    }

    const { body } = await request.json();
    const trimmed = typeof body === 'string' ? body.trim() : '';
    if (!trimmed) {
      return NextResponse.json({ error: 'Text zpětné vazby je povinný' }, { status: 400 });
    }
    if (trimmed.length > MAX_BODY_LENGTH) {
      return NextResponse.json({ error: 'Text je příliš dlouhý' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('feedback')
      .insert({
        author_profile_id: profile.id,
        body: trimmed,
        created_by_profile_id: profile.id,
        updated_by_profile_id: profile.id,
      })
      .select(AUTHOR_SELECT)
      .single();

    if (error) throw error;

    const issue = await createFeedbackIssue(trimmed);
    if (issue) {
      try {
        // RLS only lets admins update feedback, so the system link uses the
        // service client. Failure here must not lose the note itself.
        const adminClient = createAdminClient();
        const { data: linked, error: linkError } = await adminClient
          .from('feedback')
          .update({ github_issue_number: issue.number, github_issue_url: issue.url })
          .eq('id', data.id)
          .select(AUTHOR_SELECT)
          .single();
        if (linkError) throw linkError;
        revalidatePath('/zpetna-vazba');
        return NextResponse.json({ data: linked }, { status: 201 });
      } catch (linkError) {
        serverLogger.console.error('POST /api/feedback link error:', linkError);
      }
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    serverLogger.console.error('POST /api/feedback error:', error);
    return NextResponse.json({ error: 'Nepodařilo se odeslat zpětnou vazbu' }, { status: 500 });
  }
}
