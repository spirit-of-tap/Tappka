import type { Database } from "@/lib/supabase/database.types"
import type { Tables } from "@/lib/supabase/tables"

export type Crossfertilization = Tables<"crossfertilizations">
export type CrossKind = Database["public"]["Enums"]["cross_kind"]

/** Order and wording of the portfolio sheet's "Typ crossfertilizace" dropdown. */
export const CROSS_KIND_LABELS: Record<CrossKind, string> = {
  training_session: "Training Session",
  business_meeting: "Business Meeting",
  project_meeting: "Projektová schůzka",
  tap_spirit: "TAP Spirit",
  other: "Jiné",
}

export const CROSS_KINDS = Object.keys(CROSS_KIND_LABELS) as CrossKind[]

/** A TS the student joined as a cross, with just what the cross table shows. */
export interface JoinedCrossSession {
  id: string
  topic: string
  starts_at: string
  ends_at: string
  cancelled_at: string | null
  team: { name: string } | null
}

/** The fields a student writes themselves on any cross. */
export interface CrossReflection {
  coach: string | null
  goal: string | null
  takeaway: string | null
  learningContractLink: string | null
}

/** One line of the cross table: a TS cross (team/date/topic from the TS) or a manual one. */
export interface CrossRow extends CrossReflection {
  /** Stable React key: the TS id for TS crosses, the entry id for manual ones. */
  key: string
  /** Saved row, if the student already wrote something (always set for manual crosses). */
  entryId: string | null
  trainingSessionId: string | null
  kind: CrossKind
  hostTeam: string | null
  startsAt: string
  endsAt: string | null
  topic: string | null
}

export const CROSS_SELECT =
  "id, profile_id, training_session_id, kind, host_team, starts_at, ends_at, coach, topic, goal, takeaway, learning_contract_link, created_at, updated_at"

export const JOINED_SESSION_SELECT = "id, topic, starts_at, ends_at, cancelled_at, team:teams!training_sessions_team_id_fkey(name)"
