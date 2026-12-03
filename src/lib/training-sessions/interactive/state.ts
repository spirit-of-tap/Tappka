import { z } from "zod"

/** Per-person localStorage snapshot of an interactive preparation. Shared by the shim, the bridge and the API. */
export const PREPARATION_STATE_LIMITS = {
  maxBytes: 100_000,
  maxKeys: 500,
  maxKeyLength: 200,
} as const

export type PreparationStateData = Record<string, string>

export const STATE_TOO_LARGE_MESSAGE = "Odpovědí je moc – stránka se pokusila uložit víc dat, než Tappka dovolí."

export function stateBytes(data: PreparationStateData): number {
  return new TextEncoder().encode(JSON.stringify(data)).length
}

export const preparationStateSchema = z.object({
  data: z
    .record(z.string().min(1).max(PREPARATION_STATE_LIMITS.maxKeyLength), z.string())
    .refine((data) => Object.keys(data).length <= PREPARATION_STATE_LIMITS.maxKeys, { message: STATE_TOO_LARGE_MESSAGE })
    .refine((data) => stateBytes(data) <= PREPARATION_STATE_LIMITS.maxBytes, { message: STATE_TOO_LARGE_MESSAGE }),
})

/** Coerces a DB jsonb value into string-only state; anything else is dropped. */
export function toStateData(value: unknown): PreparationStateData {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return {}
  return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string"))
}
