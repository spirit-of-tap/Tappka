import type { SupabaseClient } from "@supabase/supabase-js"

import { findOrCreateProjectTag } from "@/lib/projects/mutations"
import type { Database } from "@/lib/supabase/database.types"

import { PROJECT_TAG_DIRECTION, TIME_TRACKING_MESSAGES } from "./constants"
import { findOrCreateTeamTag, isUsableTag } from "./queries"
import type { TimeDirection } from "./types"

export interface EntryTagInput {
  direction: TimeDirection
  /** `undefined` = unchanged (PATCH), `null` = no tag. */
  tagId?: string | null
  /** Draft name of a team tag to create or reuse on save. */
  newTagName?: string
}

export type EntryTagResult =
  | { ok: true; tagId: string | null | undefined }
  | { ok: false; message: string }

/**
 * Turns the tag part of an entry request into the `tag_id` to store: checks that an existing
 * tag is usable by the profile (system tag, own team or own project) and creates the team
 * tag for a draft name; for Projekt a draft name creates or joins a project instead. `tagId: undefined` in the result means "leave unchanged".
 */
export async function resolveEntryTag(
  supabase: SupabaseClient<Database>,
  profile: { id: string; team_id: string | null },
  input: EntryTagInput,
): Promise<EntryTagResult> {
  if (input.newTagName !== undefined && input.direction === PROJECT_TAG_DIRECTION) {
    const result = await findOrCreateProjectTag(supabase, profile, input.newTagName)
    if (!result.ok) return { ok: false, message: TIME_TRACKING_MESSAGES.projectNeedsTeam }
    return { ok: true, tagId: result.tagId }
  }

  if (input.newTagName !== undefined) {
    if (profile.team_id === null) return { ok: false, message: TIME_TRACKING_MESSAGES.tagNeedsTeam }
    const tag = await findOrCreateTeamTag(
      supabase,
      { id: profile.id, team_id: profile.team_id },
      input.direction,
      input.newTagName,
    )
    return { ok: true, tagId: tag.id }
  }

  if (input.tagId !== undefined && input.tagId !== null && !(await isUsableTag(supabase, profile, input.tagId))) {
    return { ok: false, message: TIME_TRACKING_MESSAGES.invalidTag }
  }
  return { ok: true, tagId: input.tagId }
}
