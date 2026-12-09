import { describe, expect, it } from "vitest"

import { formatMissingParts, memberCardProgress } from "./card-progress"

const EMPTY = {
  role: null,
  roleDescription: null,
  sharePercent: null,
  shareCzk: null,
  selfEvaluation: null,
  peerFeedback: null,
  atp: null,
}

describe("memberCardProgress", () => {
  it("lists every part of an empty card as missing", () => {
    expect(memberCardProgress(EMPTY)).toEqual({
      filled: 0,
      total: 6,
      missing: [
        "Role v projektu",
        "Popis role",
        "Vlastní podíl",
        "Vlastní hodnocení role",
        "Zpětná vazba od ostatních",
        "ATP projektu",
      ],
    })
  })

  it("counts the share once (% or Kč) and ignores whitespace-only text", () => {
    const progress = memberCardProgress({ ...EMPTY, role: "Finance", shareCzk: 30000, atp: "   " })
    expect(progress.filled).toBe(2)
    expect(progress.missing).toContain("ATP projektu")
  })
})

describe("formatMissingParts", () => {
  it("lowercases labels but keeps acronyms", () => {
    expect(formatMissingParts(["Popis role", "ATP projektu"])).toBe("Chybí: popis role, ATP projektu.")
  })
})
