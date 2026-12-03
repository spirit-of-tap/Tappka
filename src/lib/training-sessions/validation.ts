import { z } from "zod"

import { TS_LIMITS } from "./constants"
import { INTERACTIVE_HTML_MAX_BYTES, PREPARATION_KINDS } from "./preparation-input"

const ATTENDANCE_STATUSES = ["present", "absent", "excused", "late"] as const

export const FACILITATOR_REQUIRED_MESSAGE = "Vyber aspoň jednu osobu na facilitaci"

const nullableText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => (value ? value : null))

const sessionFields = z.object({
  topic: z.string().trim().min(1).max(TS_LIMITS.topicMax),
  description: nullableText(TS_LIMITS.descriptionMax),
  startsAt: z.iso.datetime({ offset: true }),
  endsAt: z.iso.datetime({ offset: true }),
  roomId: z.uuid().nullable(),
  locationNote: nullableText(TS_LIMITS.locationNoteMax),
  guestCapacity: z.number().int().min(0).max(TS_LIMITS.guestCapacityMax),
  // A custom issue (not .min) so the API passes the Czech message through to the client.
  facilitatorIds: z
    .array(z.uuid())
    .max(TS_LIMITS.facilitatorsMax)
    .refine((ids) => ids.length > 0, { message: FACILITATOR_REQUIRED_MESSAGE }),
})

function hasValidDuration(value: { startsAt: string; endsAt: string }): boolean {
  const duration = new Date(value.endsAt).getTime() - new Date(value.startsAt).getTime()
  return duration > 0 && duration <= TS_LIMITS.maxDurationMs
}

const DURATION_ERROR = {
  message: "Konec musí být po začátku a TS může trvat nejvýše 12 hodin",
  path: ["endsAt"],
}

export const sessionInputSchema = sessionFields.refine(hasValidDuration, DURATION_ERROR)
export type SessionInput = z.infer<typeof sessionInputSchema>

export const sessionPatchSchema = z
  .discriminatedUnion("kind", [
    sessionFields.extend({ kind: z.literal("update") }),
    z.object({ kind: z.literal("cancel") }),
    z.object({ kind: z.literal("restore") }),
  ])
  .refine((value) => value.kind !== "update" || hasValidDuration(value), DURATION_ERROR)
export type SessionPatch = z.infer<typeof sessionPatchSchema>

const contentJsonSchema = z.record(z.string(), z.unknown())

// Saving publishes: there is no draft state for preparation.
export const preparationInputSchema = z.object({
  contentJson: contentJsonSchema,
  kind: z.enum(PREPARATION_KINDS).default("rich"),
  // Slack over the byte cap for multi-byte text; checkPreparationInput enforces the exact limit.
  interactiveHtml: z.string().max(INTERACTIVE_HTML_MAX_BYTES).nullable().default(null),
})

export const reflectionInputSchema = z.object({ contentJson: contentJsonSchema })

export const attendanceInputSchema = z.object({
  attendees: z
    .array(z.object({ profileId: z.uuid(), status: z.enum(ATTENDANCE_STATUSES) }))
    .max(TS_LIMITS.attendeesMax),
})

export function isCapacityBelowGuests(newCapacity: number, guestCount: number): boolean {
  return newCapacity < guestCount
}
