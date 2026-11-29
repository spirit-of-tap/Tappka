import { NextRequest, NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';
import { listGitHubIssueComments } from '@/lib/github/issues';

interface RouteContext {
  params: Promise<{ issueNumber: string }>;
}

/** The GitHub discussion of one issue, for the idea detail. */
export async function GET(_request: NextRequest, { params }: RouteContext) {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  if (!claimsData?.claims?.sub) return NextResponse.json({ error: 'Neautorizováno' }, { status: 401 });

  const issueNumber = Number((await params).issueNumber);
  if (!Number.isInteger(issueNumber) || issueNumber <= 0) {
    return NextResponse.json({ error: 'Neplatné číslo issue' }, { status: 400 });
  }

  const comments = await listGitHubIssueComments(issueNumber);
  if (comments === null) {
    return NextResponse.json({ error: 'GitHub je teď nedostupný' }, { status: 502 });
  }
  return NextResponse.json({ data: comments });
}
