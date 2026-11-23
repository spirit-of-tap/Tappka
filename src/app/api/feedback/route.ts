import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCurrentUserProfile } from '@/lib/auth-helpers';
import { createFeedbackIssue } from '@/lib/github/issues';
import { composeFeedbackBody } from '@/lib/feedback/content';
import { FEEDBACK_LIMITS, isOwnFeedbackImageKey } from '@/lib/feedback/limits';
import { isFeedbackKind } from '@/lib/feedback/status';
import { getPublicStorageUrl } from '@/lib/storage/public-url';
import { serverLogger } from "@/lib/server-logger";

/** Issues are public and permanent, so one author cannot flood the repo. */
const MAX_FEEDBACK_PER_DAY = FEEDBACK_LIMITS.maxPerDay;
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

    const payload = (await request.json()) as {
      title?: unknown;
      details?: unknown;
      imageKeys?: unknown;
      kind?: unknown;
    };
    const title = typeof payload.title === 'string' ? payload.title.trim() : '';
    const details = typeof payload.details === 'string' ? payload.details.trim() : '';
    const imageKeys = Array.isArray(payload.imageKeys) ? payload.imageKeys : [];
    const kind = isFeedbackKind(payload.kind) ? payload.kind : 'idea';

    if (!title) {
      return NextResponse.json({ error: 'Napiš, o co jde' }, { status: 400 });
    }
    if (title.length > FEEDBACK_LIMITS.titleMaxLength || details.length > FEEDBACK_LIMITS.detailsMaxLength) {
      return NextResponse.json({ error: 'Text je příliš dlouhý' }, { status: 400 });
    }
    if (
      imageKeys.length > FEEDBACK_LIMITS.maxImages ||
      !imageKeys.every((key): key is string => typeof key === 'string' && isOwnFeedbackImageKey(key, profile.id))
    ) {
      return NextResponse.json({ error: 'Neplatné obrázky' }, { status: 400 });
    }

    const trimmed = composeFeedbackBody(
      title,
      details,
      imageKeys.map((key) => getPublicStorageUrl('images', key)),
    );
    if (trimmed.length > FEEDBACK_LIMITS.bodyMaxLength) {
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

    const issue = await createFeedbackIssue(trimmed, kind);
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
