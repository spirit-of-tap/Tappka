import type { SupabaseClient } from "@supabase/supabase-js"

import type { Database } from "@/lib/supabase/database.types"

import { UNIQUE_VIOLATION } from "./constants"
import type { MemberCardValues, PostmotorolaValues, PremotorolaValues, ProjectFormValues } from "./validation"

type Client = SupabaseClient<Database>

export type CreateProjectResult =
  | { ok: true; projectId: string }
  | { ok: false; reason: "name_taken"; existingProjectId: string | null }

/** `ILIKE` pattern matching `value` literally (case-insensitive equality). */
function literalIlike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`)
}

/** The project with this exact name (case-insensitive, trimmed), if any. */
export async function findProjectIdByName(supabase: Client, name: string): Promise<string | null> {
  const { data, error } = await supabase
    .from("projects")
    .select("id")
    .ilike("name", literalIlike(name.trim()))
    .limit(1)
    .maybeSingle()

  if (error) throw error
  return data?.id ?? null
}

/** Adds the profile to the project; joining twice is a no-op. */
export async function joinProject(supabase: Client, projectId: string, profileId: string): Promise<void> {
  const { error } = await supabase
    .from("project_members")
    .upsert({ project_id: projectId, profile_id: profileId }, { onConflict: "project_id,profile_id", ignoreDuplicates: true })

  if (error) throw error
}

/** Removes the profile from the project (its share and reflection go with it). */
export async function leaveProject(supabase: Client, projectId: string, profileId: string): Promise<void> {
  const { error } = await supabase
    .from("project_members")
    .delete()
    .eq("project_id", projectId)
    .eq("profile_id", profileId)

  if (error) throw error
}

/**
 * Creates a project and makes its creator a member. A name that already exists (another
 * person may have just created it) is reported with the existing project's id, so the
 * caller can offer to join instead of creating a duplicate.
 */
export async function createProject(
  supabase: Client,
  profileId: string,
  values: Partial<ProjectFormValues> & Pick<ProjectFormValues, "name" | "accounting_team_id">,
): Promise<CreateProjectResult> {
  const { data, error } = await supabase
    .from("projects")
    .insert({ ...values, created_by_profile_id: profileId, updated_by_profile_id: profileId })
    .select("id")
    .single()

  if (error?.code === UNIQUE_VIOLATION) {
    return { ok: false, reason: "name_taken", existingProjectId: await findProjectIdByName(supabase, values.name) }
  }
  if (error) throw error

  await joinProject(supabase, data.id, profileId)
  return { ok: true, projectId: data.id }
}

export type UpdateProjectResult = { ok: true } | { ok: false; reason: "name_taken" }

export async function updateProject(
  supabase: Client,
  projectId: string,
  profileId: string,
  values: ProjectFormValues,
): Promise<UpdateProjectResult> {
  const { error } = await supabase
    .from("projects")
    .update({ ...values, updated_by_profile_id: profileId, updated_at: new Date().toISOString() })
    .eq("id", projectId)

  if (error?.code === UNIQUE_VIOLATION) return { ok: false, reason: "name_taken" }
  if (error) throw error
  return { ok: true }
}

export async function setProjectLogo(
  supabase: Client,
  projectId: string,
  profileId: string,
  logo: string | null,
): Promise<void> {
  const { error } = await supabase
    .from("projects")
    .update({ logo, updated_by_profile_id: profileId, updated_at: new Date().toISOString() })
    .eq("id", projectId)

  if (error) throw error
}

/** Saves the member's own card: role (public), share (project-internal) and self-evaluation + feedback (private). ATP and Premotorola have their own savers. */
export async function saveMemberCard(
  supabase: Client,
  projectId: string,
  profileId: string,
  values: MemberCardValues,
): Promise<void> {
  const now = new Date().toISOString()
  const key = { project_id: projectId, profile_id: profileId }

  const { error: memberError } = await supabase
    .from("project_members")
    .update({ role: values.role, role_description: values.role_description, updated_at: now })
    .eq("project_id", projectId)
    .eq("profile_id", profileId)
  if (memberError) throw memberError

  const { error: shareError } = await supabase
    .from("project_member_shares")
    .upsert(
      { ...key, share_percent: values.share_percent, share_czk: values.share_czk, updated_at: now },
      { onConflict: "project_id,profile_id" },
    )
  if (shareError) throw shareError

  const { error: reflectionError } = await supabase
    .from("project_member_reflections")
    .upsert(
      {
        ...key,
        self_evaluation: values.self_evaluation,
        peer_feedback: values.peer_feedback,
        updated_at: now,
      },
      { onConflict: "project_id,profile_id" },
    )
  if (reflectionError) throw reflectionError
}

/** Čas tag id of a project (every project owns one, created by trigger). */
export async function getProjectTagId(supabase: Client, projectId: string): Promise<string> {
  const { data, error } = await supabase.from("time_tags").select("id").eq("project_id", projectId).single()

  if (error) throw error
  return data.id
}

export type ProjectTagForNameResult = { ok: true; tagId: string } | { ok: false; reason: "needs_team" }

/**
 * Čas picker: a new name typed for Projekt. An existing project with that name is joined,
 * otherwise a project booked under the person's team is created. Returns the project's tag.
 */
export async function findOrCreateProjectTag(
  supabase: Client,
  profile: { id: string; team_id: string | null },
  name: string,
): Promise<ProjectTagForNameResult> {
  let projectId = await findProjectIdByName(supabase, name)

  if (projectId === null) {
    if (profile.team_id === null) return { ok: false, reason: "needs_team" }
    const created = await createProject(supabase, profile.id, { name: name.trim(), accounting_team_id: profile.team_id })
    projectId = created.ok ? created.projectId : created.existingProjectId
    if (projectId === null) throw new Error("Project vanished right after a unique violation")
  }

  await joinProject(supabase, projectId, profile.id)
  return { ok: true, tagId: await getProjectTagId(supabase, projectId) }
}

/** Saves the Premotorola (private reflection columns `pre_*`); other reflection parts stay. */
export async function savePremotorola(
  supabase: Client,
  projectId: string,
  profileId: string,
  values: PremotorolaValues,
): Promise<void> {
  const { error } = await supabase
    .from("project_member_reflections")
    .upsert(
      { project_id: projectId, profile_id: profileId, ...values, updated_at: new Date().toISOString() },
      { onConflict: "project_id,profile_id" },
    )
  if (error) throw error
}

export async function createPostmotorola(
  supabase: Client,
  projectId: string,
  profileId: string,
  values: PostmotorolaValues,
): Promise<void> {
  const { error } = await supabase
    .from("project_postmotorolas")
    .insert({ project_id: projectId, profile_id: profileId, ...values })
  if (error) throw error
}

export async function updatePostmotorola(supabase: Client, id: string, values: PostmotorolaValues): Promise<void> {
  const { error } = await supabase
    .from("project_postmotorolas")
    .update({ ...values, updated_at: new Date().toISOString() })
    .eq("id", id)
  if (error) throw error
}

export async function deletePostmotorola(supabase: Client, id: string): Promise<void> {
  const { error } = await supabase.from("project_postmotorolas").delete().eq("id", id)
  if (error) throw error
}

/** Links (or unlinks) one of the member's own published essays as theory applied in the project. */
export async function setEssayLinked(
  supabase: Client,
  projectId: string,
  profileId: string,
  essayId: string,
  linked: boolean,
): Promise<void> {
  const key = { project_id: projectId, profile_id: profileId, essay_id: essayId }
  const { error } = linked
    ? await supabase.from("project_member_essays").upsert(key, { onConflict: "project_id,profile_id,essay_id", ignoreDuplicates: true })
    : await supabase
        .from("project_member_essays")
        .delete()
        .eq("project_id", projectId)
        .eq("profile_id", profileId)
        .eq("essay_id", essayId)
  if (error) throw error
}
