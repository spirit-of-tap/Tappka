import type { Tables } from "@/lib/supabase/tables"

export type Project = Tables<"projects">
export type ProjectMemberRow = Tables<"project_members">
export type ProjectMemberShare = Tables<"project_member_shares">
export type ProjectMemberReflection = Tables<"project_member_reflections">
export type ProjectPostmotorola = Tables<"project_postmotorolas">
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

/** One of a person's published essays (for linking theory to a project). */
export interface EssayRef {
  id: string
  title: string
  bookTitle: string | null
  bookCover: string | null
  /** Podcast, conference … when the essay is not about a book. */
  sourceTitle: string | null
}

/** ATP: an essay a member applied in the project (public, like the essay). */
export interface ProjectTheory {
  essay: EssayRef
  profile: Pick<ProjectPersonRef, "id" | "name" | "picture">
}

export type MyReflection = Pick<
  ProjectMemberReflection,
  | "self_evaluation"
  | "peer_feedback"
  | "atp"
  | "pre_learning_goals"
  | "pre_theory"
  | "pre_skills"
  | "pre_success_criteria"
>

/** Everything the project page shows; shares and reflection are present only when RLS lets the viewer see them. */
export interface ProjectDetail extends ProjectSummary {
  /** Keyed by profile id: visible to the project's members, coaches and admins. */
  shares: Record<string, Pick<ProjectMemberShare, "share_percent" | "share_czk">>
  /** The viewer's own private card part (incl. Premotorola), or `null` when not written yet / not a member. */
  myReflection: MyReflection | null
  /** The viewer's own Postmotorolas, newest milestone first. */
  myPostmotorolas: ProjectPostmotorola[]
  /** Essays members applied in the project (ATP), newest link first. */
  theory: ProjectTheory[]
}

/** One project on someone's profile, with that person's role. */
export interface ProfileProject {
  project: ProjectSummary
  member: ProjectMember
}
