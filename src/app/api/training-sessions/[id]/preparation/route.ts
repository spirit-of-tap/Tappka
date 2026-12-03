import { NextResponse } from "next/server"

import { contentTextFromJson, EMPTY_DOC } from "@/lib/essays/content-text"
import type { Json } from "@/lib/supabase/database.types"
import { scheduleSessionSync } from "@/lib/training-sessions/calendar-sync"
import { checkPreparationInput } from "@/lib/training-sessions/preparation-input"
import { preparationInputSchema } from "@/lib/training-sessions/validation"

import {
  errorResponse,
  isApiFailure,
  mutationFailed,
  parseJson,
  requirePreparationEditor,
  requireTsApiContext,
} from "../../_shared"

const HTTP_UNPROCESSABLE = 422

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const context = await requireTsApiContext()
  if (isApiFailure(context)) return context.response
  const session = await requirePreparationEditor(context, (await params).id)
  if (isApiFailure(session)) return session.response
  const input = await parseJson(request, preparationInputSchema)
  if (isApiFailure(input)) return input.response
  const invalid = checkPreparationInput(input)
  if (invalid) return errorResponse(invalid, HTTP_UNPROCESSABLE).response

  const { data: existing, error: existingError } = await context.supabase
    .from("training_session_preparations")
    .select("published_at")
    .eq("training_session_id", session.id)
    .maybeSingle()
  if (existingError) return mutationFailed(existingError).response

  // Saving publishes. An interactive preparation is only its page (no text); a rich one with an
  // empty document means there is no preparation.
  const interactive = input.kind === "interactive"
  const contentJson = interactive ? EMPTY_DOC : input.contentJson
  const contentText = contentTextFromJson(contentJson)
  const hasContent = interactive || contentText !== ""
  const publishedAt = hasContent ? (existing?.published_at ?? new Date().toISOString()) : null

  const content = {
    content_json: contentJson as Json,
    content_text: contentText,
    published_at: publishedAt,
    updated_by_profile_id: context.profileId,
    kind: input.kind,
    // Saving as rich text drops the interactive page; the editor warns before that.
    interactive_html: interactive ? (input.interactiveHtml?.trim() ?? null) : null,
  }

  const { error } = existing
    ? await context.supabase
        .from("training_session_preparations")
        .update(content)
        .eq("training_session_id", session.id)
    : await context.supabase
        .from("training_session_preparations")
        .insert({ ...content, training_session_id: session.id, created_by_profile_id: context.profileId })
  if (error) return mutationFailed(error).response
  // The team calendar marks published preparations; only a publish/unpublish changes the event.
  if (Boolean(existing?.published_at) !== Boolean(publishedAt)) scheduleSessionSync(session.id)
  return NextResponse.json({ data: { publishedAt } })
}
