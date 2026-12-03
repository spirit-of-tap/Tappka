import { describe, expect, it } from "vitest"

import { PREPARATION_STATE_LIMITS, preparationStateSchema, stateBytes } from "./state"

describe("preparationStateSchema", () => {
  it("accepts string values within the limits", () => {
    expect(preparationStateSchema.safeParse({ data: { "kviz:q1": "b", "checklist": "[1,2]" } }).success).toBe(true)
    expect(preparationStateSchema.safeParse({ data: {} }).success).toBe(true)
  })

  it("rejects non-string values", () => {
    expect(preparationStateSchema.safeParse({ data: { a: 1 } }).success).toBe(false)
    expect(preparationStateSchema.safeParse({ data: { a: null } }).success).toBe(false)
  })

  it("rejects too many keys and too long keys", () => {
    const many = Object.fromEntries(Array.from({ length: PREPARATION_STATE_LIMITS.maxKeys + 1 }, (_, i) => [`k${i}`, "x"]))
    expect(preparationStateSchema.safeParse({ data: many }).success).toBe(false)
    const longKey = "k".repeat(PREPARATION_STATE_LIMITS.maxKeyLength + 1)
    expect(preparationStateSchema.safeParse({ data: { [longKey]: "x" } }).success).toBe(false)
  })

  it("rejects a snapshot over the byte limit, counting multi-byte characters", () => {
    const fits = { a: "x".repeat(PREPARATION_STATE_LIMITS.maxBytes - 20) }
    expect(stateBytes(fits)).toBeLessThanOrEqual(PREPARATION_STATE_LIMITS.maxBytes)
    expect(preparationStateSchema.safeParse({ data: fits }).success).toBe(true)
    const tooBig = { a: "č".repeat(PREPARATION_STATE_LIMITS.maxBytes / 2) }
    expect(preparationStateSchema.safeParse({ data: tooBig }).success).toBe(false)
  })
})
