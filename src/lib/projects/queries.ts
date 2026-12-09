import type { SupabaseClient } from "@supabase/supabase-js"

import type { Database } from "@/lib/supabase/database.types"

import type { MemberCardFields } from "./card-progress"
import type {
  Project,
  ProfileProject,
  ProjectDetail,
  ProjectImage,
  ProjectMember,
  ProjectPersonRef,
  ProjectSummary,
  ProjectTeamRef,
} from "./types"

type Client = SupabaseClient<Database>

const PROJECT_SELECT = `
  *,
  accounting_team:teams!projects_accounting_team_id_fkey(id, name, color, picture, ico),
  project_images(id, storage_key, width, height, created_at),
  project_members(
    role,
    role_description,
    created_at,
    profile:profiles!project_members_profile_id_fkey(
      id, name, picture,
      team:teams!profiles_team_id_fkey(id, name, color)
    )
  )
`

interface MemberRow {
  role: string | null
  role_description: string | null
  created_at: string
  /** `null` when RLS hides the profile (access removed). */
  profile: (Omit<ProjectPersonRef, "name"> & { name: string | null }) | null
}

type ProjectRow = Project & {
  accounting_team: ProjectTeamRef
  project_members: MemberRow[]
  project_images: ProjectImage[]
}

type HoursByMember = Map<string, number>

function hoursKey(projectId: string, profileId: string): string {
  return `${projectId}:${profileId}`
}

/** Tracked Čas hours per project member (across teams, via `project_member_hours`). */
async function loadMemberHours(supabase: Client, projectIds: readonly string[]): Promise<HoursByMember> {
  const hours: HoursByMember = new Map()
  if (projectIds.length === 0) return hours

  const { data, error } = await supabase.rpc("project_member_hours", { p_project_ids: [...projectIds] })
  if (error) throw error
  for (const row of data ?? []) hours.set(hoursKey(row.project_id, row.profile_id), Number(row.total_ms))
  return hours
}

function toSummary(row: ProjectRow, hours: HoursByMember): ProjectSummary {
  const { project_members: memberRows, accounting_team: accountingTeam, project_images: imageRows, ...project } = row
  const members: ProjectMember[] = memberRows
    .filter((member): member is MemberRow & { profile: NonNullable<MemberRow["profile"]> } => member.profile !== null)
    .map((member) => ({
      profile: { ...member.profile, name: member.profile.name ?? "" },
      role: member.role,
      roleDescription: member.role_description,
      joinedAt: member.created_at,
      trackedMs: hours.get(hoursKey(row.id, member.profile.id)) ?? 0,
    }))
    .sort((a, b) => b.trackedMs - a.trackedMs || a.profile.name.localeCompare(b.profile.name, "cs"))

  return {
    ...project,
    accountingTeam,
    members,
    trackedMs: members.reduce((sum, member) => sum + member.trackedMs, 0),
    images: [...imageRows].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id)),
  }
}

async function toSummaries(supabase: Client, rows: ProjectRow[]): Promise<ProjectSummary[]> {
  const hours = await loadMemberHours(
    supabase,
    rows.map((row) => row.id),
  )
  return rows.map((row) => toSummary(row, hours))
}

/** Every project (they are public), newest first. */
export async function listProjects(supabase: Client): Promise<ProjectSummary[]> {
  const { data, error } = await supabase
    .from("projects")
    .select(PROJECT_SELECT)
    .order("created_at", { ascending: false })

  if (error) throw error
  return toSummaries(supabase, (data ?? []) as unknown as ProjectRow[])
}

/** Projects booked under a team company (for the team's Komunita page). */
export async function listTeamProjects(supabase: Client, teamId: string): Promise<ProjectSummary[]> {
  const { data, error } = await supabase
    .from("projects")
    .select(PROJECT_SELECT)
    .eq("accounting_team_id", teamId)
    .order("created_at", { ascending: false })

  if (error) throw error
  return toSummaries(supabase, (data ?? []) as unknown as ProjectRow[])
}

/** Projects a person is (or was, until leaving) a member of, with their role; running ones first. */
export async function listProfileProjects(supabase: Client, profileId: string): Promise<ProfileProject[]> {
  const { data: memberships, error: membershipError } = await supabase
    .from("project_members")
    .select("project_id")
    .eq("profile_id", profileId)

  if (membershipError) throw membershipError
  const projectIds = (memberships ?? []).map((row) => row.project_id)
  if (projectIds.length === 0) return []

  const { data, error } = await supabase.from("projects").select(PROJECT_SELECT).in("id", projectIds)
  if (error) throw error

  const summaries = await toSummaries(supabase, (data ?? []) as unknown as ProjectRow[])
  return summaries
    .flatMap((project) => {
      const member = project.members.find((candidate) => candidate.profile.id === profileId)
      return member ? [{ project, member }] : []
    })
    .sort(
      (a, b) =>
        Number(a.project.ended_on !== null) - Number(b.project.ended_on !== null) ||
        (b.project.started_on ?? b.project.created_at).localeCompare(a.project.started_on ?? a.project.created_at),
    )
}

/** One project with everything the viewer may see (shares and own reflection go through RLS). */
export async function getProject(
  supabase: Client,
  projectId: string,
  viewerProfileId: string | null,
): Promise<ProjectDetail | null> {
  const { data, error } = await supabase.from("projects").select(PROJECT_SELECT).eq("id", projectId).maybeSingle()
  if (error) throw error
  if (data === null) return null

  const [[summary], sharesResult, reflectionResult] = await Promise.all([
    toSummaries(supabase, [data as unknown as ProjectRow]),
    supabase.from("project_member_shares").select("profile_id, share_percent, share_czk").eq("project_id", projectId),
    viewerProfileId === null
      ? Promise.resolve({ data: null, error: null })
      : supabase
          .from("project_member_reflections")
          .select("self_evaluation, peer_feedback, atp")
          .eq("project_id", projectId)
          .eq("profile_id", viewerProfileId)
          .maybeSingle(),
  ])

  if (sharesResult.error) throw sharesResult.error
  if (reflectionResult.error) throw reflectionResult.error

  const shares: ProjectDetail["shares"] = {}
  for (const share of sharesResult.data ?? []) {
    shares[share.profile_id] = { share_percent: share.share_percent, share_czk: share.share_czk }
  }

  return { ...summary, shares, myReflection: reflectionResult.data ?? null }
}

/** Teams a project can be booked under (active ones), by name. */
export async function listAccountingTeams(supabase: Client): Promise<ProjectTeamRef[]> {
  const { data, error } = await supabase
    .from("teams")
    .select("id, name, color, picture, ico")
    .is("removed_at", null)
    .order("name", { ascending: true })

  if (error) throw error
  return data ?? []
}

/** The viewer's own card in each of their projects (role, share, private reflection), by project id. */
export async function listMyCards(supabase: Client, profileId: string): Promise<Record<string, MemberCardFields>> {
  const [members, shares, reflections] = await Promise.all([
    supabase.from("project_members").select("project_id, role, role_description").eq("profile_id", profileId),
    supabase.from("project_member_shares").select("project_id, share_percent, share_czk").eq("profile_id", profileId),
    supabase
      .from("project_member_reflections")
      .select("project_id, self_evaluation, peer_feedback, atp")
      .eq("profile_id", profileId),
  ])
  if (members.error) throw members.error
  if (shares.error) throw shares.error
  if (reflections.error) throw reflections.error

  const shareByProject = new Map((shares.data ?? []).map((row) => [row.project_id, row]))
  const reflectionByProject = new Map((reflections.data ?? []).map((row) => [row.project_id, row]))

  const cards: Record<string, MemberCardFields> = {}
  for (const member of members.data ?? []) {
    const share = shareByProject.get(member.project_id)
    const reflection = reflectionByProject.get(member.project_id)
    cards[member.project_id] = {
      role: member.role,
      roleDescription: member.role_description,
      sharePercent: share?.share_percent ?? null,
      shareCzk: share?.share_czk ?? null,
      selfEvaluation: reflection?.self_evaluation ?? null,
      peerFeedback: reflection?.peer_feedback ?? null,
      atp: reflection?.atp ?? null,
    }
  }
  return cards
}
