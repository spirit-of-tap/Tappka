import type { SupabaseClient } from "@supabase/supabase-js"

import type { Database } from "@/lib/supabase/database.types"

import { TIME_ENTRY_WITH_TAG_SELECT } from "./constants"
import { computeDurationMs } from "./duration"
import { findTeamTagByName, listNewTeamTags } from "./tag-catalog"
import type { TagCatalog, TeamMember, TimeDirection, TimeEntryWithTag, TimeRange, TimeTag } from "./types"

type Client = SupabaseClient<Database>

export interface ListEntriesParams {
  profileIds: readonly string[]
  /** Inclusive range start (entries ending after it are included). */
  from: Date | string
  /** Exclusive range end (entries starting before it are included). */
  to: Date | string
  direction?: TimeDirection
  tagId?: string
}

/** PostgREST caps responses at `max_rows` (1000); longer ranges are fetched page by page. */
const LIST_PAGE_SIZE = 1000

/** Smallest representable entry, used when `now` is not after a timer's start (clock skew). */
const MIN_TIMER_DURATION_MS = 1

/** Normalises to a `Z` ISO string so it is safe inside PostgREST `or()` filters. */
function toIso(value: Date | string): string {
  return (typeof value === "string" ? new Date(value) : value).toISOString()
}

/** The profile's running timer (row with `ended_at is null`), or `null`. */
export async function getActiveTimer(supabase: Client, profileId: string): Promise<TimeEntryWithTag | null> {
  const { data, error } = await supabase
    .from("time_entries")
    .select(TIME_ENTRY_WITH_TAG_SELECT)
    .eq("profile_id", profileId)
    .is("ended_at", null)
    .maybeSingle()

  if (error) throw error
  return (data as TimeEntryWithTag | null) ?? null
}

/** A single entry visible to the caller (RLS), or `null`. */
export async function getEntry(supabase: Client, entryId: string): Promise<TimeEntryWithTag | null> {
  const { data, error } = await supabase
    .from("time_entries")
    .select(TIME_ENTRY_WITH_TAG_SELECT)
    .eq("id", entryId)
    .maybeSingle()

  if (error) throw error
  return (data as TimeEntryWithTag | null) ?? null
}

/**
 * Entries of the given profiles intersecting `[from, to)`:
 * `started_at < to AND (ended_at IS NULL OR ended_at > from)`, newest first.
 * Running timers are included. RLS limits what the caller can see. Long ranges (months,
 * a whole team for a year) exceed one PostgREST page, so pages are fetched until short.
 */
export async function listEntries(supabase: Client, params: ListEntriesParams): Promise<TimeEntryWithTag[]> {
  if (params.profileIds.length === 0) return []

  const fromIso = toIso(params.from)
  const toIsoValue = toIso(params.to)
  // Keyed by id: offset paging is not a snapshot, so a row pushed down by a timer started
  // between two page requests could otherwise appear (and be summed) twice.
  const byId = new Map<string, TimeEntryWithTag>()

  for (let offset = 0; ; offset += LIST_PAGE_SIZE) {
    let query = supabase
      .from("time_entries")
      .select(TIME_ENTRY_WITH_TAG_SELECT)
      .in("profile_id", [...params.profileIds])
      .lt("started_at", toIsoValue)
      .or(`ended_at.is.null,ended_at.gt.${fromIso}`)

    if (params.direction !== undefined) query = query.eq("direction", params.direction)
    if (params.tagId !== undefined) query = query.eq("tag_id", params.tagId)

    // `id` breaks ties so pages never skip or repeat rows with equal `started_at`.
    const { data, error } = await query
      .order("started_at", { ascending: false })
      .order("id", { ascending: true })
      .range(offset, offset + LIST_PAGE_SIZE - 1)

    if (error) throw error
    const page = (data ?? []) as TimeEntryWithTag[]
    for (const entry of page) byId.set(entry.id, entry)
    if (page.length < LIST_PAGE_SIZE) return [...byId.values()]
  }
}

/** Active members of a team, ordered by name. */
export async function listTeamMembers(supabase: Client, teamId: string): Promise<TeamMember[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, name, picture")
    .eq("team_id", teamId)
    .is("access_removed_at", null)
    .order("name", { ascending: true })

  if (error) throw error
  return (data ?? []).map((member) => ({ id: member.id, name: member.name ?? "", picture: member.picture }))
}

/** All entries of a team's active members intersecting the week (one query). */
export async function listTeamMemberEntries(
  supabase: Client,
  teamId: string,
  range: TimeRange,
): Promise<{ members: TeamMember[]; entries: TimeEntryWithTag[] }> {
  const members = await listTeamMembers(supabase, teamId)
  const entries = await listEntries(supabase, {
    profileIds: members.map((member) => member.id),
    from: range.from,
    to: range.to,
  })
  return { members, entries }
}

export interface TagScope {
  /** The team whose Practise tags are included (system tags always are). */
  teamId: string | null
  /** Projects whose Projekt tags are included. */
  projectIds?: readonly string[]
  /** Further tags by id (e.g. the project tags a team's entries use, for reporting). */
  tagIds?: readonly string[]
}

/**
 * System tags plus the scope's team and project tags, ordered by name. Filtered explicitly
 * because everyone can read every project tag and coaches / admins every team's tags (RLS).
 */
export async function listTags(supabase: Client, scope: TagScope): Promise<TimeTag[]> {
  const filters = ["system_key.not.is.null"]
  if (scope.teamId !== null) filters.push(`team_id.eq.${scope.teamId}`)
  if (scope.projectIds && scope.projectIds.length > 0) filters.push(`project_id.in.(${scope.projectIds.join(",")})`)
  if (scope.tagIds && scope.tagIds.length > 0) filters.push(`id.in.(${scope.tagIds.join(",")})`)

  const { data, error } = await supabase.from("time_tags").select("*").or(filters.join(",")).order("name", { ascending: true })

  if (error) throw error
  return data ?? []
}

/** Ids of the projects the profile is a member of. */
export async function listMemberProjectIds(supabase: Client, profileId: string): Promise<string[]> {
  const { data, error } = await supabase.from("project_members").select("project_id").eq("profile_id", profileId)

  if (error) throw error
  return (data ?? []).map((row) => row.project_id)
}

/** Ids of the team tags the profile chose to see. */
export async function listSelectedTagIds(supabase: Client, profileId: string): Promise<string[]> {
  const { data, error } = await supabase.from("time_tag_selections").select("tag_id").eq("profile_id", profileId)

  if (error) throw error
  return (data ?? []).map((row) => row.tag_id)
}

/** When the profile last reviewed its tag settings, or `null`. */
export async function getTagsReviewedAt(supabase: Client, profileId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from("time_tracking_preferences")
    .select("tags_reviewed_at")
    .eq("profile_id", profileId)
    .maybeSingle()

  if (error) throw error
  return data?.tags_reviewed_at ?? null
}

export interface TagCatalogWithReview extends TagCatalog {
  reviewedAt: string | null
}

/** Usable tags, the profile's shown team tags and how many new team tags await review. */
export async function getTagCatalog(
  supabase: Client,
  profile: { id: string; team_id: string | null },
): Promise<TagCatalogWithReview> {
  const [projectIds, selectedTagIds, reviewedAt] = await Promise.all([
    listMemberProjectIds(supabase, profile.id),
    listSelectedTagIds(supabase, profile.id),
    getTagsReviewedAt(supabase, profile.id),
  ])
  const tags = await listTags(supabase, { teamId: profile.team_id, projectIds })
  const newTags = listNewTeamTags({ tags, selectedTagIds: new Set(selectedTagIds), reviewedAt, profileId: profile.id })
  return { tags, selectedTagIds, newTagCount: newTags.length, reviewedAt }
}

/** True when `tagId` is a system tag, a Practise tag of the profile's team or the tag of one of its projects. */
export async function isUsableTag(
  supabase: Client,
  profile: { id: string; team_id: string | null },
  tagId: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from("time_tags")
    .select("team_id, system_key, project_id")
    .eq("id", tagId)
    .maybeSingle()

  if (error) throw error
  if (data === null) return false
  if (data.system_key !== null) return true
  if (data.team_id !== null) return data.team_id === profile.team_id
  if (data.project_id === null) return false

  const { data: membership, error: membershipError } = await supabase
    .from("project_members")
    .select("project_id")
    .eq("project_id", data.project_id)
    .eq("profile_id", profile.id)
    .maybeSingle()

  if (membershipError) throw membershipError
  return membership !== null
}

/** PostgREST / Postgres code for a unique violation (two people creating the same tag at once). */
const UNIQUE_VIOLATION = "23505"

async function findTeamTagByNameInDb(
  supabase: Client,
  teamId: string,
  direction: TimeDirection,
  name: string,
): Promise<TimeTag | undefined> {
  const { data, error } = await supabase
    .from("time_tags")
    .select("*")
    .eq("team_id", teamId)
    .eq("direction", direction)

  if (error) throw error
  return findTeamTagByName(data ?? [], direction, name)
}

/**
 * The team tag a saved entry should use for a draft tag name: an existing tag with the same
 * name (case- and whitespace-insensitive) or a newly created one. Either way the profile
 * sees it in its picker from now on. Called only when an entry is saved, so typos made
 * while picking never reach the team.
 */
export async function findOrCreateTeamTag(
  supabase: Client,
  profile: { id: string; team_id: string },
  direction: TimeDirection,
  name: string,
): Promise<TimeTag> {
  let tag = await findTeamTagByNameInDb(supabase, profile.team_id, direction, name)
  if (!tag) {
    const { data, error } = await supabase
      .from("time_tags")
      .insert({
        team_id: profile.team_id,
        direction,
        name: name.trim(),
        created_by_profile_id: profile.id,
        updated_by_profile_id: profile.id,
      })
      .select("*")
      .single()

    if (error?.code === UNIQUE_VIOLATION) {
      tag = await findTeamTagByNameInDb(supabase, profile.team_id, direction, name)
    } else if (error) {
      throw error
    } else {
      tag = data
    }
  }
  if (!tag) throw new Error("Team tag vanished right after a unique violation")

  await setTagSelected(supabase, profile.id, tag.id, true)
  return tag
}

/** Shows (`selected`) or hides a team tag in the profile's tag picker; idempotent. */
export async function setTagSelected(
  supabase: Client,
  profileId: string,
  tagId: string,
  selected: boolean,
): Promise<void> {
  const { error } = selected
    ? await supabase
        .from("time_tag_selections")
        .upsert({ profile_id: profileId, tag_id: tagId }, { onConflict: "profile_id,tag_id", ignoreDuplicates: true })
    : await supabase.from("time_tag_selections").delete().eq("profile_id", profileId).eq("tag_id", tagId)

  if (error) throw error
}

/** Marks every team tag existing at `now` as reviewed (no longer announced as new). */
export async function markTagsReviewed(supabase: Client, profileId: string, now: Date = new Date()): Promise<string> {
  const reviewedAt = now.toISOString()
  const { error } = await supabase
    .from("time_tracking_preferences")
    .upsert(
      { profile_id: profileId, tags_reviewed_at: reviewedAt, updated_at: reviewedAt },
      { onConflict: "profile_id" },
    )

  if (error) throw error
  return reviewedAt
}

/**
 * Stops the profile's running timer at `now` (no minimum length, always saved).
 * Returns the stopped entry, or `null` when nothing was running.
 */
export async function stopActiveTimer(
  supabase: Client,
  profileId: string,
  now: Date = new Date(),
): Promise<TimeEntryWithTag | null> {
  const active = await getActiveTimer(supabase, profileId)
  if (!active) return null

  const endedMs = Math.max(now.getTime(), Date.parse(active.started_at) + MIN_TIMER_DURATION_MS)
  const endedAt = new Date(endedMs).toISOString()
  const { data, error } = await supabase
    .from("time_entries")
    .update({
      ended_at: endedAt,
      duration_ms: computeDurationMs(active.started_at, endedAt),
      updated_by_profile_id: profileId,
    })
    .eq("id", active.id)
    .eq("profile_id", profileId)
    .is("ended_at", null)
    .select(TIME_ENTRY_WITH_TAG_SELECT)
    .maybeSingle()

  if (error) throw error
  return (data as TimeEntryWithTag | null) ?? null
}
