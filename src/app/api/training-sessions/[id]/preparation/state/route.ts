import { NextResponse } from "next/server"

import { preparationStateSchema, toStateData } from "@/lib/training-sessions/interactive/state"

import {
  errorResponse,
  invalidIdFailure,
  isApiFailure,
  isValidId,
  mutationFailed,
  parseJson,
  requireTsApiContext,
  type TsApiContext,
} from "../../../_shared"

const HTTP_FORBIDDEN = 403
const RLS_VIOLATION = "42501"

const TABLE = "training_session_preparation_state"

interface RouteParams {
  params: Promise<{ id: string }>
}

async function resolve(params: RouteParams["params"]): Promise<{ context: TsApiContext; sessionId: string } | { response: NextResponse }> {
  const context = await requireTsApiContext()
  if (isApiFailure(context)) return context
  const { id } = await params
  if (!isValidId(id)) return invalidIdFailure()
  return { context, sessionId: id }
}

/** The caller's own saved answers for this session's interactive preparation. */
export async function GET(_request: Request, { params }: RouteParams) {
  const resolved = await resolve(params)
  if ("response" in resolved) return resolved.response
  const { context, sessionId } = resolved
  const { data, error } = await context.supabase
    .from(TABLE)
    .select("data")
    .eq("training_session_id", sessionId)
    .eq("profile_id", context.profileId)
    .maybeSingle()
  if (error) return mutationFailed(error).response
  return NextResponse.json({ data: toStateData(data?.data) })
}

/** Replaces the caller's snapshot. RLS limits writes to sessions whose preparation the caller can see. */
export async function PUT(request: Request, { params }: RouteParams) {
  const resolved = await resolve(params)
  if ("response" in resolved) return resolved.response
  const { context, sessionId } = resolved
  const input = await parseJson(request, preparationStateSchema)
  if (isApiFailure(input)) return input.response

  const { error } = await context.supabase.from(TABLE).upsert(
    {
      training_session_id: sessionId,
      profile_id: context.profileId,
      data: input.data,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "training_session_id,profile_id" },
  )
  if (error?.code === RLS_VIOLATION) return errorResponse("K této přípravě nemáš přístup", HTTP_FORBIDDEN).response
  if (error) return mutationFailed(error).response
  return NextResponse.json({ data: { saved: true } })
}

/** "Začít znovu": forgets the caller's answers. */
export async function DELETE(_request: Request, { params }: RouteParams) {
  const resolved = await resolve(params)
  if ("response" in resolved) return resolved.response
  const { context, sessionId } = resolved
  const { error } = await context.supabase
    .from(TABLE)
    .delete()
    .eq("training_session_id", sessionId)
    .eq("profile_id", context.profileId)
  if (error) return mutationFailed(error).response
  return NextResponse.json({ data: { deleted: true } })
}
