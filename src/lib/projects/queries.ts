import type { SupabaseClient } from "@supabase/supabase-js"

import type { Database } from "@/lib/supabase/database.types"

import { toPremotorola, type MemberCardFields } from "./card-progress"
import type {
  EssayRef,
  MyReflection,
  Project,
  ProfileProject,
  ProjectDetail,
  ProjectPostmotorola,
  ProjectTheory,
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

const REFLECTION_SELECT =
  "self_evaluation, peer_feedback, atp, pre_learning_goals, pre_theory, pre_skills, pre_success_criteria"

/** Essay columns needed for an `EssayRef` (the title lives on the latest revision). */
const ESSAY_REF_SELECT = `
  id, removed_at, published_at,
  essay_revisions(title, revision_no),
  book:books!book_id(title_cs, google_books_cover_url),
  content_source:content_sources!content_source_id(title)
`

interface EssayRefRow {
  id: string
  removed_at: string | null
  published_at: string | null
  essay_revisions: { title: string; revision_no: number }[]
  book: { title_cs: string; google_books_cover_url: string | null } | null
  content_source: { title: string } | null
}

function toEssayRef(row: EssayRefRow): EssayRef | null {
  if (row.removed_at !== null || row.published_at === null) return null
  const latest = [...row.essay_revisions].sort((a, b) => b.revision_no - a.revision_no)[0]
  return {
    id: row.id,
    title: latest?.title || row.book?.title_cs || "Esej bez názvu",
    bookTitle: row.book?.title_cs ?? null,
    bookCover: row.book?.google_books_cover_url ?? null,
    sourceTitle: row.content_source?.title ?? null,
  }
}

/** The person's published essays, newest first (to link their theory to a project). */
export async function listMyPublishedEssays(supabase: Client, profileId: string): Promise<EssayRef[]> {
  const { data, error } = await supabase
    .from("essays")
    .select(ESSAY_REF_SELECT)
    .eq("author_profile_id", profileId)
    .not("published_at", "is", null)
    .is("removed_at", null)
    .order("published_at", { ascending: false })

  if (error) throw error
  return ((data ?? []) as unknown as EssayRefRow[]).flatMap((row) => toEssayRef(row) ?? [])
}

async function listProjectTheory(supabase: Client, project: ProjectSummary): Promise<ProjectTheory[]> {
  const { data, error } = await supabase
    .from("project_member_essays")
    .select(`profile_id, created_at, essay:essays!project_member_essays_essay_id_fkey(${ESSAY_REF_SELECT})`)
    .eq("project_id", project.id)
    .order("created_at", { ascending: false })

  if (error) throw error
  const people = new Map(project.members.map((member) => [member.profile.id, member.profile]))
  return ((data ?? []) as unknown as { profile_id: string; essay: EssayRefRow | null }[]).flatMap((row) => {
    const essay = row.essay ? toEssayRef(row.essay) : null
    const person = people.get(row.profile_id)
    if (!essay || !person) return []
    return [{ essay, profile: { id: person.id, name: person.name, picture: person.picture } }]
  })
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

  const [summary] = await toSummaries(supabase, [data as unknown as ProjectRow])
  const [sharesResult, reflectionResult, postmotorolaResult, theory] = await Promise.all([
    supabase.from("project_member_shares").select("profile_id, share_percent, share_czk").eq("project_id", projectId),
    viewerProfileId === null
      ? Promise.resolve({ data: null, error: null })
      : supabase
          .from("project_member_reflections")
          .select(REFLECTION_SELECT)
          .eq("project_id", projectId)
          .eq("profile_id", viewerProfileId)
          .maybeSingle(),
    viewerProfileId === null
      ? Promise.resolve({ data: [], error: null })
      : supabase
          .from("project_postmotorolas")
          .select("*")
          .eq("project_id", projectId)
          .eq("profile_id", viewerProfileId)
          .order("occurred_on", { ascending: false })
          .order("created_at", { ascending: false }),
    listProjectTheory(supabase, summary),
  ])

  if (sharesResult.error) throw sharesResult.error
  if (reflectionResult.error) throw reflectionResult.error
  if (postmotorolaResult.error) throw postmotorolaResult.error

  const shares: ProjectDetail["shares"] = {}
  for (const share of sharesResult.data ?? []) {
    shares[share.profile_id] = { share_percent: share.share_percent, share_czk: share.share_czk }
  }

  return {
    ...summary,
    shares,
    myReflection: (reflectionResult.data as MyReflection | null) ?? null,
    myPostmotorolas: (postmotorolaResult.data ?? []) as ProjectPostmotorola[],
    theory,
  }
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
  const [members, shares, reflections, essays, postmotorolas] = await Promise.all([
    supabase.from("project_members").select("project_id, role, role_description").eq("profile_id", profileId),
    supabase.from("project_member_shares").select("project_id, share_percent, share_czk").eq("profile_id", profileId),
    supabase.from("project_member_reflections").select(`project_id, ${REFLECTION_SELECT}`).eq("profile_id", profileId),
    supabase.from("project_member_essays").select("project_id").eq("profile_id", profileId),
    supabase.from("project_postmotorolas").select("project_id").eq("profile_id", profileId),
  ])
  if (members.error) throw members.error
  if (shares.error) throw shares.error
  if (reflections.error) throw reflections.error
  if (essays.error) throw essays.error
  if (postmotorolas.error) throw postmotorolas.error

  const shareByProject = new Map((shares.data ?? []).map((row) => [row.project_id, row]))
  const reflectionByProject = new Map(
    ((reflections.data ?? []) as unknown as (MyReflection & { project_id: string })[]).map((row) => [row.project_id, row]),
  )
  const countBy = (rows: { project_id: string }[] | null) => {
    const counts = new Map<string, number>()
    for (const row of rows ?? []) counts.set(row.project_id, (counts.get(row.project_id) ?? 0) + 1)
    return counts
  }
  const essayCounts = countBy(essays.data)
  const postmotorolaCounts = countBy(postmotorolas.data)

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
      premotorola: toPremotorola(reflection ?? null),
      linkedEssayCount: essayCounts.get(member.project_id) ?? 0,
      postmotorolaCount: postmotorolaCounts.get(member.project_id) ?? 0,
    }
  }
  return cards
}
