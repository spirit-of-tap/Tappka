import { SupabaseClient } from '@supabase/supabase-js';

import type { Database, Json } from '@/lib/supabase/database.types';

import { contentTextFromJson, normalizeContentJson } from './content-text';
import { countWords } from './text-stats';
import { pointsNumber } from '@/lib/books/points';
import { POINTS_ELIGIBLE_LIST_STATUSES } from '@/lib/books/types';
import { getCurrentSemesterRange } from '@/lib/metrics/periods';
import type { HighlightCategory } from '@/lib/books/types';
import type {
  EssayWithDetails,
  EssayCommentWithAuthor,
  EssayCoachReadWithProfile,
  CoachReviewEssay,
  CoachReviewFilters,
  CoachReviewResult,
  EssayFilters,
  EssayRevisionSummary,
  EssayViewerItem,
  EssayVoterItem,
} from './types';

const PAGE_SIZE_DEFAULT = 20;
/** How many revisions the history panel shows. Older ones are reachable only by scrolling the DB. */
const REVISION_HISTORY_LIMIT = 50;
const REVISION_SNIPPET_LENGTH = 160;
/** Candidate pool size for popularity ranking — big enough to rank properly, small enough to stay cheap. */
const POPULAR_CANDIDATE_LIMIT = 200;
const MS_PER_MONTH = 30 * 24 * 60 * 60 * 1000;

const ESSAY_DETAIL_SELECT = `
  *,
  essay_revisions(title, content_json, revision_no, invalid_since, created_at, updated_at),
  essay_votes(count),
  essay_views(count),
  essay_comments(count),
  author:profiles!author_profile_id(id, name, picture, role, team_id),
  book:books!book_id(id, title_cs, author, book_points, list_status, is_rocket_model, google_books_cover_url, highlight_category:highlight_categories(*)),
  content_source:content_sources!content_source_id(id, kind, title, creator, points, status)
`;

interface EssayRevisionEmbed {
  title: string;
  content_json: Json;
  revision_no: number;
  invalid_since: string | null;
  created_at?: string;
  updated_at?: string;
}

interface CountEmbed {
  count: number;
}

interface EssayRawRow {
  id: string;
  author_profile_id: string;
  book_id: string | null;
  frozen_book_points: string | null;
  published_at: string | null;
  pinned_at: string | null;
  pinned_by_profile_id: string | null;
  removed_at: string | null;
  created_at: string;
  updated_at: string;
  created_by_profile_id: string;
  updated_by_profile_id: string;
  essay_revisions?: EssayRevisionEmbed[] | null;
  essay_votes?: CountEmbed[] | null;
  essay_views?: CountEmbed[] | null;
  essay_comments?: CountEmbed[] | null;
  author: EssayWithDetails['author'];
  book: (Omit<NonNullable<EssayWithDetails['book']>, 'highlight_category'> & {
    highlight_category?: HighlightCategory | HighlightCategory[] | null;
  }) | null;
  content_source_id: string | null;
  content_source: EssayWithDetails['content_source'];
}

/**
 * Picks the latest non-invalid essay revision (highest revision_no).
 */
export function pickLatestRevision<
  T extends { revision_no: number; invalid_since: string | null },
>(revisions: T[] | null | undefined): T | null {
  const valid = (revisions ?? []).filter((r) => r.invalid_since == null);
  if (valid.length === 0) return null;

  return valid.reduce((best, row) => (row.revision_no > best.revision_no ? row : best));
}

/**
 * Maps raw PostgREST essay rows (with revision + count embeds) to EssayWithDetails.
 */
function mapEssayRows(rows: EssayRawRow[]): EssayWithDetails[] {
  return rows.map((row) => {
    const {
      essay_revisions,
      essay_votes,
      essay_views,
      essay_comments,
      created_by_profile_id: _createdBy,
      updated_by_profile_id: _updatedBy,
      book,
      content_source,
      ...rest
    } = row;

    const revision = pickLatestRevision(essay_revisions);
    // Heals legacy `{}` rows (title-only saves) at read time so renderers
    // never receive an invalid doc, even before the data fixup runs.
    const content_json = normalizeContentJson((revision?.content_json ?? {}) as object);
    const revisionTime = revision?.updated_at || revision?.created_at;
    const effectiveUpdatedAt =
      revisionTime && new Date(revisionTime) > new Date(rest.updated_at)
        ? revisionTime
        : rest.updated_at;

    return {
      ...rest,
      updated_at: effectiveUpdatedAt,
      book: book
        ? { ...book, highlight_category: Array.isArray(book.highlight_category) ? book.highlight_category[0] ?? null : book.highlight_category ?? null }
        : null,
      content_source: content_source ?? null,
      title: revision?.title ?? '',
      content_json,
      content_text: contentTextFromJson(content_json),
      vote_count: Number(essay_votes?.[0]?.count ?? 0),
      view_count: Number(essay_views?.[0]?.count ?? 0),
      comment_count: Number(essay_comments?.[0]?.count ?? 0),
    };
  });
}

/**
 * Popularity score: votes are the stronger quality signal, so they're
 * weighted 3x over views (mirrors the essay_count*3 + book_points weighting
 * used for book rankings elsewhere). Ties break to the newer essay.
 */
function sortByPopularity(essays: EssayWithDetails[]): EssayWithDetails[] {
  return [...essays].sort((a, b) => {
    const scoreA = a.vote_count * 3 + a.view_count;
    const scoreB = b.vote_count * 3 + b.view_count;
    if (scoreB !== scoreA) return scoreB - scoreA;
    return b.created_at.localeCompare(a.created_at);
  });
}

/**
 * Resolves essay IDs whose latest-ish revisions match a title search.
 * Searches all non-invalid revisions (may match older titles).
 */
async function findEssayIdsByTitleSearch(
  supabase: SupabaseClient<Database>,
  search: string,
): Promise<string[]> {
  const safe = search.replace(/[%_]/g, '\\$&');
  const { data, error } = await supabase
    .from('essay_revisions')
    .select('essay_id')
    .ilike('title', `%${safe}%`)
    .is('invalid_since', null);

  if (error) throw error;

  return [...new Set((data ?? []).map((row: { essay_id: string }) => row.essay_id))];
}

export async function getEssays(
  supabase: SupabaseClient<Database>,
  filters?: EssayFilters,
): Promise<EssayWithDetails[]> {
  const page = filters?.page ?? 1;
  const pageSize = filters?.pageSize ?? PAGE_SIZE_DEFAULT;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const sort = filters?.sort ?? 'recent';

  let tagBookIds: string[] | null = null;
  if (filters?.tag) {
    const { data: tagRow, error: tagLookupError } = await supabase
      .from('tags')
      .select('id')
      .eq('name', filters.tag)
      .maybeSingle();
    if (tagLookupError) throw tagLookupError;
    if (!tagRow) return [];

    const { data: taggedBooks, error: tagError } = await supabase
      .from('book_tags')
      .select('book_id')
      .eq('tag_id', tagRow.id);
    if (tagError) throw tagError;
    tagBookIds = [...new Set((taggedBooks ?? []).map((b: { book_id: string }) => b.book_id))];
    if (tagBookIds.length === 0) return [];
  }

  let searchEssayIds: string[] | null = null;
  if (filters?.search?.trim()) {
    searchEssayIds = await findEssayIdsByTitleSearch(supabase, filters.search.trim());
    if (searchEssayIds.length === 0) return [];
  }

  const isPopularSort = sort === 'best' || sort === 'month';

  // Popularity ranking needs its own candidate pool: pagination by recency
  // has to happen *after* ranking by votes/views, not before, or the ranking
  // only ever reorders whatever page of recent rows happened to be fetched.
  const buildQuery = (sinceIso?: string) => {
    let q = supabase
      .from('essays')
      .select(ESSAY_DETAIL_SELECT)
      .not('published_at', 'is', null)
      .is('removed_at', null)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false });

    if (isPopularSort) {
      if (sinceIso) q = q.gte('created_at', sinceIso);
      q = q.limit(POPULAR_CANDIDATE_LIMIT);
    } else {
      q = q.range(from, to);
    }

    if (filters?.authorProfileId) q = q.eq('author_profile_id', filters.authorProfileId);
    if (filters?.bookId) q = q.eq('book_id', filters.bookId);
    if (filters?.contentSourceId) q = q.eq('content_source_id', filters.contentSourceId);
    if (tagBookIds) q = q.in('book_id', tagBookIds);
    if (searchEssayIds) q = q.in('id', searchEssayIds);

    return q;
  };

  const monthAgo = new Date(Date.now() - MS_PER_MONTH).toISOString();
  const { data, error } = await buildQuery(sort === 'month' ? monthAgo : undefined);
  if (error) throw error;

  let essays = mapEssayRows((data ?? []) as unknown as EssayRawRow[]);

  // A quiet month shouldn't leave the section empty — widen to the most
  // recent candidates regardless of date if the month's pool is too thin.
  if (sort === 'month' && essays.length < pageSize) {
    const { data: fallbackData, error: fallbackError } = await buildQuery();
    if (fallbackError) throw fallbackError;
    essays = mapEssayRows((fallbackData ?? []) as unknown as EssayRawRow[]);
  }

  if (isPopularSort) {
    return sortByPopularity(essays).slice(from, to + 1);
  }

  return essays;
}

/** Rows per request when walking a complete list — below Supabase's max_rows (1000). */
const ALL_ESSAYS_PAGE_SIZE = 100;

/**
 * Walks pages until a short page signals the end. Collecting in pages keeps
 * each request small and avoids PostgREST's row ceiling silently truncating
 * the list.
 */
export async function collectPagedResults<T>(
  fetchPage: (page: number) => Promise<T[]>,
  pageSize: number,
): Promise<T[]> {
  const results: T[] = [];
  for (let page = 1; ; page += 1) {
    const batch = await fetchPage(page);
    results.push(...batch);
    if (batch.length < pageSize) return results;
  }
}

/**
 * Fetches every essay matching the filters, ignoring the pagination limits
 * used by feeds. The popularity sort is applied to the complete set because
 * `getEssays`' 'best' ranking only ever looks at a bounded candidate pool.
 */
export async function getAllEssays(
  supabase: SupabaseClient<Database>,
  filters: Omit<EssayFilters, 'page' | 'pageSize'> = {},
): Promise<EssayWithDetails[]> {
  const { sort, ...rest } = filters;
  const essays = await collectPagedResults(
    (page) =>
      getEssays(supabase, {
        ...rest,
        // Recency order paginates cleanly, so rank by popularity afterwards.
        sort: sort === 'best' ? 'recent' : sort,
        page,
        pageSize: ALL_ESSAYS_PAGE_SIZE,
      }),
    ALL_ESSAYS_PAGE_SIZE,
  );

  return sort === 'best' ? sortByPopularity(essays) : essays;
}

/**
 * The author's unpublished essays. An essay stays a koncept until it is first
 * saved with a title, and nothing else lists it, so without this an untitled
 * essay is reachable only by its URL.
 */
export async function getMyDraftEssays(
  supabase: SupabaseClient<Database>,
  profileId: string,
): Promise<EssayWithDetails[]> {
  const { data, error } = await supabase
    .from('essays')
    .select(ESSAY_DETAIL_SELECT)
    .eq('author_profile_id', profileId)
    .is('published_at', null)
    .is('removed_at', null)
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return mapEssayRows((data ?? []) as unknown as EssayRawRow[]);
}

export async function getEssaysByTeam(
  supabase: SupabaseClient<Database>,
  teamId: string,
  filters?: Pick<EssayFilters, 'page' | 'pageSize' | 'search'>,
): Promise<EssayWithDetails[]> {
  const page = filters?.page ?? 1;
  const pageSize = filters?.pageSize ?? PAGE_SIZE_DEFAULT;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data: teamProfiles, error: teamError } = await supabase
    .from('profiles')
    .select('id')
    .eq('team_id', teamId)
    .is('access_removed_at', null);

  if (teamError) throw teamError;

  const profileIds = (teamProfiles ?? []).map((p: { id: string }) => p.id);
  if (profileIds.length === 0) return [];

  let searchEssayIds: string[] | null = null;
  if (filters?.search?.trim()) {
    searchEssayIds = await findEssayIdsByTitleSearch(supabase, filters.search.trim());
    if (searchEssayIds.length === 0) return [];
  }

  let teamQuery = supabase
    .from('essays')
    .select(ESSAY_DETAIL_SELECT)
    .not('published_at', 'is', null)
    .is('removed_at', null)
    .in('author_profile_id', profileIds)
    .order('created_at', { ascending: false })
    .range(from, to);

  if (searchEssayIds) {
    teamQuery = teamQuery.in('id', searchEssayIds);
  }

  const { data, error } = await teamQuery;
  if (error) throw error;

  return mapEssayRows((data ?? []) as unknown as EssayRawRow[]);
}

export async function getEssayById(
  supabase: SupabaseClient<Database>,
  essayId: string,
): Promise<EssayWithDetails | null> {
  const { data, error } = await supabase
    .from('essays')
    .select(ESSAY_DETAIL_SELECT)
    .eq('id', essayId)
    .is('removed_at', null)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const rows = mapEssayRows([data as unknown as EssayRawRow]);
  return rows[0] ?? null;
}

export async function getEssayRevisions(
  supabase: SupabaseClient<Database>,
  essayId: string,
  limit: number = REVISION_HISTORY_LIMIT,
): Promise<EssayRevisionSummary[]> {
  const { data, error } = await supabase
    .from('essay_revisions')
    .select('revision_no, title, content_json, created_at, updated_at')
    .eq('essay_id', essayId)
    .is('invalid_since', null)
    .order('revision_no', { ascending: false })
    .limit(limit);

  if (error) throw error;

  return (data ?? []).map((row) => {
    const text = contentTextFromJson(row.content_json);
    return {
      revision_no: row.revision_no,
      title: row.title,
      created_at: row.created_at,
      updated_at: row.updated_at,
      word_count: countWords(text),
      snippet: text.slice(0, REVISION_SNIPPET_LENGTH),
    };
  });
}

export interface EssayFullRevision {
  revision_no: number;
  title: string;
  content_json: object;
  content_text: string;
  created_at: string;
  updated_at: string;
}

export async function getEssayFullRevisions(
  supabase: SupabaseClient<Database>,
  essayId: string,
): Promise<EssayFullRevision[]> {
  const { data, error } = await supabase
    .from('essay_revisions')
    .select('revision_no, title, content_json, created_at, updated_at')
    .eq('essay_id', essayId)
    .is('invalid_since', null)
    .order('revision_no', { ascending: true });

  if (error) throw error;

  return (data ?? []).map((row) => {
    const content_json = normalizeContentJson((row.content_json ?? {}) as object);
    return {
      revision_no: row.revision_no,
      title: row.title,
      content_json,
      content_text: contentTextFromJson(content_json),
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  });
}

export async function getEssayAuthorInfo(
  supabase: SupabaseClient<Database>,
  essayId: string,
): Promise<{ id: string; title: string; authorProfileId: string } | null> {
  const { data, error } = await supabase
    .from('essays')
    .select('id, author_profile_id, essay_revisions(title, revision_no, invalid_since)')
    .eq('id', essayId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const revision = pickLatestRevision(
    data.essay_revisions as { title: string; revision_no: number; invalid_since: string | null }[] | null,
  );

  return {
    id: data.id as string,
    title: revision?.title ?? '',
    authorProfileId: data.author_profile_id as string,
  };
}

export async function getEssayComments(
  supabase: SupabaseClient<Database>,
  essayId: string,
): Promise<EssayCommentWithAuthor[]> {
  const { data, error } = await supabase
    .from('essay_comments')
    .select(`
      *,
      author:profiles!author_profile_id(id, name, picture, role)
    `)
    .eq('essay_id', essayId)
    .is('removed_at', null)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data as EssayCommentWithAuthor[];
}

export async function getEssayViewers(
  supabase: SupabaseClient<Database>,
  essayId: string,
): Promise<EssayViewerItem[]> {
  const { data, error } = await supabase
    .from('essay_views')
    .select(`
      viewer_profile_id,
      first_viewed_at,
      last_viewed_at,
      viewer:profiles!viewer_profile_id(
        id,
        name,
        picture,
        role,
        team:teams!profiles_team_id_fkey(id, name)
      )
    `)
    .eq('essay_id', essayId)
    .order('last_viewed_at', { ascending: false });

  if (error) throw error;

  return ((data ?? []) as unknown as EssayViewerItem[]).map((item) => ({
    ...item,
    viewer: item.viewer
      ? {
          ...item.viewer,
          team: Array.isArray(item.viewer.team)
            ? (item.viewer.team[0] ?? null)
            : item.viewer.team ?? null,
        }
      : null,
  }));
}

export async function getEssayVoters(
  supabase: SupabaseClient<Database>,
  essayId: string,
): Promise<EssayVoterItem[]> {
  const { data, error } = await supabase
    .from('essay_votes')
    .select(`
      voter_profile_id,
      created_at,
      voter:profiles!voter_profile_id(
        id,
        name,
        picture,
        role,
        team:teams!profiles_team_id_fkey(id, name)
      )
    `)
    .eq('essay_id', essayId)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return ((data ?? []) as unknown as EssayVoterItem[]).map((item) => ({
    ...item,
    voter: item.voter
      ? {
          ...item.voter,
          team: Array.isArray(item.voter.team)
            ? (item.voter.team[0] ?? null)
            : item.voter.team ?? null,
        }
      : null,
  }));
}

/**
 * Lean embed for the coach review list: the list renders title, source and
 * dates only, so revision bodies (content_json of every revision) are skipped.
 */
const COACH_REVIEW_SELECT = `
  *,
  essay_revisions(title, revision_no, invalid_since, created_at, updated_at),
  essay_votes(count),
  essay_views(count),
  essay_comments(count),
  author:profiles!author_profile_id(id, name, picture, role, team_id),
  book:books!book_id(id, title_cs, author, book_points, list_status, is_rocket_model, google_books_cover_url, highlight_category:highlight_categories(*)),
  content_source:content_sources!content_source_id(id, kind, title, creator, points, status)
`;

const COACH_REVIEW_PAGE_SIZE_DEFAULT = 50;

interface CoachReviewRpcResult {
  essay_ids: string[];
  total_count: number;
  unread_count: number;
  read_count: number;
  has_more: boolean;
}

async function callCoachReviewRpc(
  supabase: SupabaseClient<Database>,
  coachProfileId: string,
  filters: CoachReviewFilters,
): Promise<CoachReviewRpcResult> {
  const { data, error } = await supabase.rpc('coach_review_filtered_ids', {
    p_coach_profile_id: coachProfileId,
    // Generated types mark the uuid non-nullable; null means "all teams".
    p_team_id: (filters.teamId ?? null) as string,
    p_tab: filters.tab ?? 'unread',
    p_rocket: filters.rocket ?? 'all',
    p_points: filters.points ?? 'all',
    p_reply: filters.reply ?? 'all',
    p_page: filters.page ?? 1,
    p_page_size: filters.pageSize ?? COACH_REVIEW_PAGE_SIZE_DEFAULT,
    p_search: filters.search?.trim() || undefined,
  });
  if (error) throw error;
  const raw = (typeof data === 'string' ? JSON.parse(data) : data) as Partial<CoachReviewRpcResult> | null;
  return {
    essay_ids: raw?.essay_ids ?? [],
    total_count: Number(raw?.total_count ?? 0),
    unread_count: Number(raw?.unread_count ?? 0),
    read_count: Number(raw?.read_count ?? 0),
    has_more: Boolean(raw?.has_more),
  };
}

/**
 * Coach review inbox. All filtering, counting and pagination happens in the
 * `coach_review_filtered_ids` RPC; this only hydrates the page of ids.
 */
export async function getCoachReviewEssays(
  supabase: SupabaseClient<Database>,
  coachProfileId: string,
  filters: CoachReviewFilters = {},
): Promise<CoachReviewResult> {
  const rpc = await callCoachReviewRpc(supabase, coachProfileId, filters);
  const base = {
    totalCount: rpc.total_count,
    unreadCount: rpc.unread_count,
    readCount: rpc.read_count,
    hasMore: rpc.has_more,
  };
  if (rpc.essay_ids.length === 0) {
    return { ...base, essays: [], commentsMap: {}, coachReadsMap: {} };
  }

  const [essayResult, commentsMap, coachReadsMap] = await Promise.all([
    supabase
      .from('essays')
      .select(COACH_REVIEW_SELECT)
      .in('id', rpc.essay_ids)
      .is('removed_at', null),
    getCommentsForEssays(supabase, rpc.essay_ids),
    getCoachReadsForEssays(supabase, rpc.essay_ids),
  ]);
  if (essayResult.error) throw essayResult.error;

  // Preserve RPC order (created_at desc)
  const order = new Map(rpc.essay_ids.map((id, idx) => [id, idx]));
  const essays: CoachReviewEssay[] = mapEssayRows((essayResult.data ?? []) as unknown as EssayRawRow[])
    .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
    // Reads are ordered newest first; read status is team-wide.
    .map((essay) => ({ ...essay, read_at: coachReadsMap[essay.id]?.[0]?.read_at ?? null }));

  return { ...base, essays, commentsMap, coachReadsMap };
}

export async function getUnreadTeamEssaysForCoach(
  supabase: SupabaseClient<Database>,
  coachProfileId: string,
  teamId?: string | null,
  limit: number = 100,
): Promise<CoachReviewEssay[]> {
  const result = await getCoachReviewEssays(supabase, coachProfileId, {
    tab: 'unread',
    teamId,
    pageSize: limit,
    page: 1,
  });
  return result.essays;
}

export async function getCoachUnreadCount(
  supabase: SupabaseClient<Database>,
  coachProfileId: string,
  teamId?: string | null,
): Promise<number> {
  const rpc = await callCoachReviewRpc(supabase, coachProfileId, { teamId, pageSize: 1 });
  return rpc.unread_count;
}

export async function getEssayCoachReads(
  supabase: SupabaseClient<Database>,
  essayId: string,
): Promise<EssayCoachReadWithProfile[]> {
  const { data, error } = await supabase
    .from('essay_coach_reads')
    .select(`
      *,
      coach:profiles!coach_profile_id(id, name, picture, role)
    `)
    .eq('essay_id', essayId)
    .order('read_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as EssayCoachReadWithProfile[];
}

/**
 * Fetches all coach reads for a set of essay IDs, grouped by essay_id.
 */
export async function getCoachReadsForEssays(
  supabase: SupabaseClient<Database>,
  essayIds: string[],
): Promise<Record<string, EssayCoachReadWithProfile[]>> {
  if (essayIds.length === 0) return {};

  const { data, error } = await supabase
    .from('essay_coach_reads')
    .select(`
      *,
      coach:profiles!coach_profile_id(id, name, picture, role)
    `)
    .in('essay_id', essayIds)
    .order('read_at', { ascending: false });

  if (error) throw error;

  const result: Record<string, EssayCoachReadWithProfile[]> = {};
  for (const row of (data ?? []) as EssayCoachReadWithProfile[]) {
    if (!result[row.essay_id]) {
      result[row.essay_id] = [];
    }
    result[row.essay_id].push(row);
  }

  return result;
}

/**
 * Fetches all comments for a set of essay IDs, grouped by essay_id.
 */
export async function getCommentsForEssays(
  supabase: SupabaseClient<Database>,
  essayIds: string[],
): Promise<Record<string, EssayCommentWithAuthor[]>> {
  if (essayIds.length === 0) return {};

  const { data, error } = await supabase
    .from('essay_comments')
    .select(`
      *,
      author:profiles!author_profile_id(id, name, picture, role)
    `)
    .in('essay_id', essayIds)
    .is('removed_at', null)
    .order('created_at', { ascending: true });

  if (error) throw error;

  const result: Record<string, EssayCommentWithAuthor[]> = {};
  for (const row of (data ?? []) as EssayCommentWithAuthor[]) {
    if (!result[row.essay_id]) {
      result[row.essay_id] = [];
    }
    result[row.essay_id].push(row);
  }

  return result;
}

/**
 * Fetches all coach comments for a set of essay IDs, grouped by essay_id.
 */
export async function getCoachCommentsForEssays(
  supabase: SupabaseClient<Database>,
  essayIds: string[],
): Promise<Record<string, EssayCommentWithAuthor[]>> {
  const all = await getCommentsForEssays(supabase, essayIds);
  const result: Record<string, EssayCommentWithAuthor[]> = {};
  for (const [essayId, comments] of Object.entries(all)) {
    const coachOnly = comments.filter((c) => c.author?.role === 'coach');
    if (coachOnly.length > 0) {
      result[essayId] = coachOnly;
    }
  }
  return result;
}

export async function getUserBookPointsStats(
  supabase: SupabaseClient<Database>,
  profileId: string,
  /** Injectable for tests / deterministic rendering. */
  now: Date = new Date(),
): Promise<{
  approved_points: number;
  pending_points: number;
  essay_count: number;
  /** Points approved in the current semester (winter Sep–Jan, summer Feb–Aug). */
  approved_points_this_semester: number;
}> {
  const [
    { data: bookEssays, error },
    { data: sourceEssays, error: sourceError },
    { data: orphanFrozenEssays, error: orphanError },
    { count },
  ] = await Promise.all([
    supabase
      .from('essays')
      .select('id, book_id, frozen_book_points, published_at, books!inner(book_points, list_status)')
      .eq('author_profile_id', profileId)
      .not('published_at', 'is', null)
      .is('removed_at', null)
      .not('book_id', 'is', null),
    supabase
      .from('essays')
      .select('id, content_source_id, frozen_book_points, published_at, content_sources!inner(points, status)')
      .eq('author_profile_id', profileId)
      .not('published_at', 'is', null)
      .is('removed_at', null)
      .not('content_source_id', 'is', null),
    // Frozen essays whose old-system book was never linked/imported at all —
    // no book_id to key on, but the earned credit still counts.
    supabase
      .from('essays')
      .select('id, frozen_book_points, published_at')
      .eq('author_profile_id', profileId)
      .not('published_at', 'is', null)
      .is('removed_at', null)
      .is('book_id', null)
      .is('content_source_id', null)
      .not('frozen_book_points', 'is', null),
    supabase
      .from('essays')
      .select('*', { count: 'exact', head: true })
      .eq('author_profile_id', profileId)
      .not('published_at', 'is', null)
      .is('removed_at', null),
  ]);

  if (error) throw error;
  if (sourceError) throw sourceError;
  if (orphanError) throw orphanError;

  type BookRow = {
    id: string;
    book_id: string;
    frozen_book_points: string | null;
    published_at: string;
    books: { book_points: number | string; list_status: string };
  };
  type SourceRow = {
    id: string;
    content_source_id: string;
    frozen_book_points: string | null;
    published_at: string;
    content_sources: { points: number; status: string };
  };
  type OrphanRow = { id: string; frozen_book_points: string; published_at: string };

  const ELIGIBLE = new Set<string>(POINTS_ELIGIBLE_LIST_STATUSES);
  const approved = new Map<string, number>();
  const approvedAt = new Map<string, string>(); // key -> published_at of the row currently credited, for earliest-wins
  const pending = new Set<string>();
  const semesterApproved = new Set<string>();
  const { start: semesterStart } = getCurrentSemesterRange(now);

  for (const row of (bookEssays ?? []) as unknown as BookRow[]) {
    if (!row.book_id) continue;

    // Legacy credit is frozen per essay. Several essays may share one book
    // record (e.g. podcast episodes imported under a single "book"), and the
    // retired system awarded each of them separately — so they must not be
    // collapsed by the live one-credit-per-book rule. Frozen credit is also
    // immune to the book's later archival.
    if (row.frozen_book_points != null) {
      const key = `frozen:${row.id}`;
      approved.set(key, pointsNumber(row.frozen_book_points));
      if (new Date(row.published_at) >= semesterStart) semesterApproved.add(key);
      continue;
    }

    const key = `book:${row.book_id}`;
    if (ELIGIBLE.has(row.books.list_status)) {
      const existingAt = approvedAt.get(key);
      if (!existingAt || row.published_at < existingAt) {
        approved.set(key, pointsNumber(row.books.book_points));
        approvedAt.set(key, row.published_at);
      }
      if (new Date(row.published_at) >= semesterStart) semesterApproved.add(key);
    } else if (row.books.list_status === 'processing') {
      pending.add(key);
    }
  }

  for (const row of (orphanFrozenEssays ?? []) as unknown as OrphanRow[]) {
    // No book_id to dedupe on — each essay is its own credit.
    const key = `orphan:${row.id}`;
    approved.set(key, pointsNumber(row.frozen_book_points));
    if (new Date(row.published_at) >= semesterStart) semesterApproved.add(key);
  }

  for (const row of (sourceEssays ?? []) as unknown as SourceRow[]) {
    if (!row.content_source_id) continue;

    // Same rule as book-linked essays: a frozen legacy value is authoritative
    // and credited per essay, regardless of the shared source record.
    if (row.frozen_book_points != null) {
      const key = `frozen:${row.id}`;
      approved.set(key, pointsNumber(row.frozen_book_points));
      if (new Date(row.published_at) >= semesterStart) semesterApproved.add(key);
      continue;
    }

    if (row.content_sources.status === 'approved') {
      approved.set(`source:${row.content_source_id}`, Number(row.content_sources.points));
      if (new Date(row.published_at) >= semesterStart) semesterApproved.add(`source:${row.content_source_id}`);
    } else if (row.content_sources.status === 'pending_review') {
      pending.add(`source:${row.content_source_id}`);
    }
  }

  const approved_points = Array.from(approved.values()).reduce((s, p) => s + p, 0);


  return {
    approved_points,
    pending_points: pending.size,
    essay_count: count ?? 0,
    approved_points_this_semester: Array.from(semesterApproved).reduce(
      (sum, key) => sum + (approved.get(key) ?? 0),
      0,
    ),
  };
}

/**
 * Calculates total approved book points for each author profile in a single query.
 */
export async function getAuthorsApprovedBookPoints(
  supabase: SupabaseClient<Database>,
  authorProfileIds: string[],
): Promise<Record<string, number>> {
  if (authorProfileIds.length === 0) return {};

  const [
    { data: bookEssays, error },
    { data: sourceEssays, error: sourceError },
    { data: orphanFrozenEssays, error: orphanError },
  ] = await Promise.all([
    supabase
      .from('essays')
      .select('id, author_profile_id, book_id, frozen_book_points, published_at, books!inner(book_points, list_status)')
      .in('author_profile_id', authorProfileIds)
      .not('published_at', 'is', null)
      .is('removed_at', null)
      .not('book_id', 'is', null),
    supabase
      .from('essays')
      .select('id, author_profile_id, content_source_id, frozen_book_points, content_sources!inner(points, status)')
      .in('author_profile_id', authorProfileIds)
      .not('published_at', 'is', null)
      .is('removed_at', null)
      .not('content_source_id', 'is', null),
    // Frozen essays whose old-system book was never linked/imported at all —
    // no book_id to key on, but the earned credit still counts.
    supabase
      .from('essays')
      .select('id, author_profile_id, frozen_book_points')
      .in('author_profile_id', authorProfileIds)
      .not('published_at', 'is', null)
      .is('removed_at', null)
      .is('book_id', null)
      .is('content_source_id', null)
      .not('frozen_book_points', 'is', null),
  ]);

  if (error) throw error;
  if (sourceError) throw sourceError;
  if (orphanError) throw orphanError;

  type BookRow = {
    id: string;
    author_profile_id: string;
    book_id: string;
    frozen_book_points: string | null;
    published_at: string;
    books: { book_points: number | string; list_status: string };
  };
  type SourceRow = {
    id: string;
    author_profile_id: string;
    content_source_id: string;
    frozen_book_points: string | null;
    content_sources: { points: number; status: string };
  };
  type OrphanRow = { id: string; author_profile_id: string; frozen_book_points: string };

  const ELIGIBLE = new Set<string>(POINTS_ELIGIBLE_LIST_STATUSES);
  const pointsByAuthor: Record<string, Map<string, number>> = {};
  const atByAuthor: Record<string, Map<string, string>> = {};
  for (const authorId of authorProfileIds) {
    pointsByAuthor[authorId] = new Map();
    atByAuthor[authorId] = new Map();
  }

  for (const row of (bookEssays ?? []) as unknown as BookRow[]) {
    if (!row.book_id) continue;
    const at = atByAuthor[row.author_profile_id];
    const points = pointsByAuthor[row.author_profile_id];
    if (!at || !points) continue;

    // Legacy credit is frozen per essay, even when several essays share a book.
    if (row.frozen_book_points != null) {
      points.set(`frozen:${row.id}`, pointsNumber(row.frozen_book_points));
      continue;
    }

    if (!ELIGIBLE.has(row.books.list_status)) continue;
    const key = `book:${row.book_id}`;
    const existingAt = at.get(key);
    if (!existingAt || row.published_at < existingAt) {
      points.set(key, pointsNumber(row.books.book_points));
      at.set(key, row.published_at);
    }
  }

  for (const row of (orphanFrozenEssays ?? []) as unknown as OrphanRow[]) {
    // No book_id to dedupe on — each essay is its own credit.
    pointsByAuthor[row.author_profile_id]?.set(`orphan:${row.id}`, pointsNumber(row.frozen_book_points));
  }

  for (const row of (sourceEssays ?? []) as unknown as SourceRow[]) {
    const points = pointsByAuthor[row.author_profile_id];
    if (!row.content_source_id || !points) continue;

    // Same rule as book-linked essays: a frozen legacy value is authoritative
    // and credited per essay, regardless of the shared source record.
    if (row.frozen_book_points != null) {
      points.set(`frozen:${row.id}`, pointsNumber(row.frozen_book_points));
      continue;
    }

    if (row.content_sources.status !== 'approved') continue;
    points.set(`source:${row.content_source_id}`, Number(row.content_sources.points));
  }

  const result: Record<string, number> = {};
  for (const [authorId, pointsMap] of Object.entries(pointsByAuthor)) {
    result[authorId] = Array.from(pointsMap.values()).reduce((sum, p) => sum + p, 0);
  }

  return result;
}

export async function getTeamBookPointsStats(
  supabase: SupabaseClient<Database>,
  teamId: string,
): Promise<{ profile: { id: string; name: string; picture: string | null }; approved_points: number; pending_points: number }[]> {
  const { data: teamProfiles, error: teamError } = await supabase
    .from('profiles')
    .select('id, name, picture')
    .eq('team_id', teamId)
    .is('access_removed_at', null);

  if (teamError) throw teamError;
  if (!teamProfiles || teamProfiles.length === 0) return [];

  const profileIds = teamProfiles.map((p: { id: string }) => p.id);

  const [
    { data: bookEssays, error: essayError },
    { data: sourceEssays, error: sourceError },
    { data: orphanFrozenEssays, error: orphanError },
  ] = await Promise.all([
    supabase
      .from('essays')
      .select('id, author_profile_id, book_id, frozen_book_points, published_at, books!inner(book_points, list_status)')
      .in('author_profile_id', profileIds)
      .not('published_at', 'is', null)
      .is('removed_at', null)
      .not('book_id', 'is', null),
    supabase
      .from('essays')
      .select('id, author_profile_id, content_source_id, frozen_book_points, content_sources!inner(points, status)')
      .in('author_profile_id', profileIds)
      .not('published_at', 'is', null)
      .is('removed_at', null)
      .not('content_source_id', 'is', null),
    // Frozen essays whose old-system book was never linked/imported at all —
    // no book_id to key on, but the earned credit still counts.
    supabase
      .from('essays')
      .select('id, author_profile_id, frozen_book_points')
      .in('author_profile_id', profileIds)
      .not('published_at', 'is', null)
      .is('removed_at', null)
      .is('book_id', null)
      .is('content_source_id', null)
      .not('frozen_book_points', 'is', null),
  ]);

  if (essayError) throw essayError;
  if (sourceError) throw sourceError;
  if (orphanError) throw orphanError;

  type BookRow = {
    id: string;
    author_profile_id: string;
    book_id: string;
    frozen_book_points: string | null;
    published_at: string;
    books: { book_points: number | string; list_status: string };
  };
  type SourceRow = {
    id: string;
    author_profile_id: string;
    content_source_id: string;
    frozen_book_points: string | null;
    content_sources: { points: number; status: string };
  };
  type OrphanRow = { id: string; author_profile_id: string; frozen_book_points: string };

  const ELIGIBLE = new Set<string>(POINTS_ELIGIBLE_LIST_STATUSES);
  const byProfile: Record<string, { approved: Map<string, number>; approvedAt: Map<string, string>; pending: Set<string> }> = {};
  for (const profileId of profileIds) {
    byProfile[profileId] = { approved: new Map(), approvedAt: new Map(), pending: new Set() };
  }

  for (const essay of (bookEssays ?? []) as unknown as BookRow[]) {
    const bucket = byProfile[essay.author_profile_id];
    if (!bucket || !essay.book_id) continue;

    // Legacy credit is frozen per essay. Several essays may share one book
    // record (e.g. podcast episodes imported under a single "book"), and the
    // retired system awarded each of them separately — so they must not be
    // collapsed by the live one-credit-per-book rule. Frozen credit is also
    // immune to the book's later archival.
    if (essay.frozen_book_points != null) {
      bucket.approved.set(`frozen:${essay.id}`, pointsNumber(essay.frozen_book_points));
      continue;
    }

    const key = `book:${essay.book_id}`;
    if (ELIGIBLE.has(essay.books.list_status)) {
      const existingAt = bucket.approvedAt.get(key);
      if (!existingAt || essay.published_at < existingAt) {
        bucket.approved.set(key, pointsNumber(essay.books.book_points));
        bucket.approvedAt.set(key, essay.published_at);
      }
    } else if (essay.books.list_status === 'processing') {
      bucket.pending.add(key);
    }
  }

  for (const essay of (orphanFrozenEssays ?? []) as unknown as OrphanRow[]) {
    const bucket = byProfile[essay.author_profile_id];
    if (!bucket) continue;
    // No book_id to dedupe on — each essay is its own credit.
    bucket.approved.set(`orphan:${essay.id}`, pointsNumber(essay.frozen_book_points));
  }

  for (const essay of (sourceEssays ?? []) as unknown as SourceRow[]) {
    const bucket = byProfile[essay.author_profile_id];
    if (!bucket || !essay.content_source_id) continue;

    // Same rule as book-linked essays: a frozen legacy value is authoritative
    // and credited per essay, regardless of the shared source record.
    if (essay.frozen_book_points != null) {
      bucket.approved.set(`frozen:${essay.id}`, pointsNumber(essay.frozen_book_points));
      continue;
    }

    const key = `source:${essay.content_source_id}`;
    if (essay.content_sources.status === 'approved') {
      if (!bucket.approved.has(key)) bucket.approved.set(key, pointsNumber(essay.content_sources.points));
    } else if (essay.content_sources.status === 'pending_review') {
      bucket.pending.add(key);
    }
  }

  return teamProfiles.map((profile) => {
    const bucket = byProfile[profile.id];
    const approved_points = Array.from(bucket.approved.values()).reduce((sum, p) => sum + p, 0);

    return {
      profile: {
        id: profile.id,
        name: profile.name ?? '',
        picture: profile.picture,
      },
      approved_points,
      pending_points: bucket.pending.size,
    };
  });
}
