import { z } from "zod"

import { LEARNING_LIMITS, PROJECT_LIMITS, PROJECT_MESSAGES } from "./constants"

/** Empty / whitespace-only text becomes `null`. */
function optionalText(max: number) {
  return z
    .string()
    .trim()
    .max(max, PROJECT_MESSAGES.tooLong)
    .transform((value) => (value === "" ? null : value))
}

/**
 * Adds `https://` to a bare domain ("ilmastudio.cz" → "https://ilmastudio.cz") and returns
 * `null` for anything that still is not an http(s) URL with a dotted host.
 */
export function normalizeUrl(input: string): string | null {
  const trimmed = input.trim()
  if (trimmed === "") return null
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    const url = new URL(withProtocol)
    if (!["http:", "https:"].includes(url.protocol) || !url.hostname.includes(".")) return null
    return url.toString().replace(/\/$/, "")
  } catch {
    return null
  }
}

const optionalUrl = z
  .string()
  .trim()
  .max(PROJECT_LIMITS.urlMax, PROJECT_MESSAGES.tooLong)
  .transform((value, ctx) => {
    if (value === "") return null
    const url = normalizeUrl(value)
    if (url === null) {
      ctx.addIssue({ code: "custom", message: PROJECT_MESSAGES.invalidUrl })
      return z.NEVER
    }
    return url
  })

/** `"12 500"` / `"12500"` → 12500; empty → `null`. Whole CZK only. */
const optionalCzk = z
  .string()
  .transform((value, ctx) => {
    const compact = value.replace(/[\s ]/g, "").replace(/Kč$/i, "")
    if (compact === "") return null
    if (!/^\d+$/.test(compact) || Number(compact) > PROJECT_LIMITS.czkMax) {
      ctx.addIssue({ code: "custom", message: PROJECT_MESSAGES.invalidCzk })
      return z.NEVER
    }
    return Number(compact)
  })

/** `"33,5"` / `"33.5"` → 33.5; empty → `null`. */
const optionalPercent = z
  .string()
  .transform((value, ctx) => {
    const compact = value.replace(/[\s%]/g, "").replace(",", ".")
    if (compact === "") return null
    const number = Number(compact)
    if (!Number.isFinite(number) || number < 0 || number > 100) {
      ctx.addIssue({ code: "custom", message: PROJECT_MESSAGES.invalidPercent })
      return z.NEVER
    }
    return Math.round(number * 100) / 100
  })

const optionalDate = z
  .string()
  .regex(/^(\d{4}-\d{2}-\d{2})?$/)
  .transform((value) => (value === "" ? null : value))

export const projectNameSchema = z
  .string()
  .trim()
  .min(1, PROJECT_MESSAGES.nameRequired)
  .max(PROJECT_LIMITS.nameMax, PROJECT_MESSAGES.nameTooLong)

/** The project form: everything is a string as typed; output matches the `projects` columns. */
export const projectFormSchema = z
  .object({
    name: projectNameSchema,
    description: optionalText(PROJECT_LIMITS.descriptionMax),
    accounting_team_id: z.uuid({ message: PROJECT_MESSAGES.accountingTeamRequired }),
    started_on: optionalDate,
    ended_on: optionalDate,
    revenue_czk: optionalCzk,
    website_url: optionalUrl,
    instagram_url: optionalUrl,
    facebook_url: optionalUrl,
    linkedin_url: optionalUrl,
    tiktok_url: optionalUrl,
  })
  .refine((value) => value.started_on === null || value.ended_on === null || value.ended_on >= value.started_on, {
    message: PROJECT_MESSAGES.invalidDates,
    path: ["ended_on"],
  })

export type ProjectFormInput = z.input<typeof projectFormSchema>
export type ProjectFormValues = z.output<typeof projectFormSchema>

/** A member's own project card: public role, share for the project, private reflection. */
export const memberCardSchema = z.object({
  role: optionalText(PROJECT_LIMITS.roleMax),
  role_description: optionalText(PROJECT_LIMITS.roleDescriptionMax),
  share_percent: optionalPercent,
  share_czk: optionalCzk,
  self_evaluation: optionalText(PROJECT_LIMITS.reflectionMax),
  peer_feedback: optionalText(PROJECT_LIMITS.reflectionMax),
})

export type MemberCardInput = z.input<typeof memberCardSchema>
export type MemberCardValues = z.output<typeof memberCardSchema>

/** First error message per field, for inline form errors. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form")
    errors[key] ??= issue.message
  }
  return errors
}

export const premotorolaSchema = z.object({
  pre_learning_goals: optionalText(LEARNING_LIMITS.premotorolaMax),
  pre_theory: optionalText(LEARNING_LIMITS.premotorolaMax),
  pre_skills: optionalText(LEARNING_LIMITS.premotorolaMax),
  pre_success_criteria: optionalText(LEARNING_LIMITS.premotorolaMax),
})

export type PremotorolaInput = z.input<typeof premotorolaSchema>
export type PremotorolaValues = z.output<typeof premotorolaSchema>

export const postmotorolaSchema = z
  .object({
    milestone: z
      .string()
      .trim()
      .min(1, "Napiš, po čem reflexi píšeš")
      .max(LEARNING_LIMITS.milestoneMax, PROJECT_MESSAGES.tooLong),
    occurred_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Vyber datum"),
    went_well: optionalText(LEARNING_LIMITS.postmotorolaMax),
    went_badly: optionalText(LEARNING_LIMITS.postmotorolaMax),
    learned: optionalText(LEARNING_LIMITS.postmotorolaMax),
    do_better: optionalText(LEARNING_LIMITS.postmotorolaMax),
    into_practice: optionalText(LEARNING_LIMITS.postmotorolaMax),
  })
  .refine(
    (value) => [value.went_well, value.went_badly, value.learned, value.do_better, value.into_practice].some(Boolean),
    { message: "Odpověz aspoň na jednu otázku", path: ["learned"] },
  )

export type PostmotorolaInput = z.input<typeof postmotorolaSchema>
export type PostmotorolaValues = z.output<typeof postmotorolaSchema>
