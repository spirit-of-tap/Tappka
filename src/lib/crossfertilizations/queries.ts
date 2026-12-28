import type { SupabaseClient } from "@supabase/supabase-js"

import type { Database } from "@/lib/supabase/database.types"

import { CROSS_SELECT, JOINED_SESSION_SELECT } from "./types"
import type { Crossfertilization, JoinedCrossSession } from "./types"

/** TS of other teams the student joined as a cross (any time; `buildCrossRows` keeps the finished ones). */
export async function listJoinedCrossSessions(
  supabase: SupabaseClient<Database>,
  profileId: string,
): Promise<JoinedCrossSession[]> {
  const { data: guests, error: guestError } = await supabase
    .from("training_session_guests")
    .select("training_session_id")
    .eq("profile_id", profileId)
  if (guestError) throw guestError

  const ids = (guests ?? []).map((g) => g.training_session_id)
  if (ids.length === 0) return []

  const { data, error } = await supabase
    .from("training_sessions")
    .select(JOINED_SESSION_SELECT)
    .in("id", ids)
    .is("removed_at", null)
  if (error) throw error
  return (data ?? []) as unknown as JoinedCrossSession[]
}

export async function listCrossEntries(
  supabase: SupabaseClient<Database>,
  profileId: string,
): Promise<Crossfertilization[]> {
  const { data, error } = await supabase
    .from("crossfertilizations")
    .select(CROSS_SELECT)
    .eq("profile_id", profileId)
  if (error) throw error
  return data ?? []
}
