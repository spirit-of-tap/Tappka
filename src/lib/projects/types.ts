import type { Tables } from "@/lib/supabase/tables"

export type Project = Tables<"projects">
export type ProjectMemberRow = Tables<"project_members">
export type ProjectMemberShare = Tables<"project_member_shares">
export type ProjectMemberReflection = Tables<"project_member_reflections">
export type ProjectImage = Pick<Tables<"project_images">, "id" | "storage_key" | "width" | "height" | "created_at">

export interface ProjectTeamRef {
  id: string
  name: string
  color: string | null
  picture: string | null
  ico: string | null
}

export interface ProjectPersonRef {
  id: string
  name: string
  picture: string | null
  team: { id: string; name: string; color: string | null } | null
}

/** Public part of a member's card: who, in which role, how many tracked hours. */
export interface ProjectMember {
  profile: ProjectPersonRef
  role: string | null
  roleDescription: string | null
  joinedAt: string
  /** Hours tracked in Čas on the project's tag. */
  trackedMs: number
}

/** A project as shown in lists and on profiles. */
export interface ProjectSummary extends Project {
  accountingTeam: ProjectTeamRef
  members: ProjectMember[]
  trackedMs: number
  /** Gallery photos, oldest first; the first one is the project's cover. */
  images: ProjectImage[]
}

/** Everything the project page shows; shares and reflection are present only when RLS lets the viewer see them. */
export interface ProjectDetail extends ProjectSummary {
  /** Keyed by profile id: visible to the project's members, coaches and admins. */
  shares: Record<string, Pick<ProjectMemberShare, "share_percent" | "share_czk">>
  /** The viewer's own private card part, or `null` when not written yet / not a member. */
  myReflection: Pick<ProjectMemberReflection, "self_evaluation" | "peer_feedback" | "atp"> | null
}

/** One project on someone's profile, with that person's role. */
export interface ProfileProject {
  project: ProjectSummary
  member: ProjectMember
}
