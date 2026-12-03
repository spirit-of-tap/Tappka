import type { SupabaseClient } from "@supabase/supabase-js"

import type { Database } from "@/lib/supabase/database.types"

import { toStateData, type PreparationStateData } from "./state"

/** The viewer's own answers in a session's interactive preparation; RLS returns only their row. */
export async function getOwnPreparationState(
  supabase: SupabaseClient<Database>,
  sessionId: string,
  profileId: string,
): Promise<PreparationStateData> {
  const { data, error } = await supabase
    .from("training_session_preparation_state")
    .select("data")
    .eq("training_session_id", sessionId)
    .eq("profile_id", profileId)
    .maybeSingle()
  if (error) throw error
  return toStateData(data?.data)
}
