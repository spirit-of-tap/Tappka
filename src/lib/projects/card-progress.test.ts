import { describe, expect, it } from "vitest"

import { EMPTY_PREMOTOROLA, formatMissingParts, isPremotorolaDone, memberCardProgress, type MemberCardFields } from "./card-progress"

const EMPTY: MemberCardFields = {
  role: null,
  roleDescription: null,
  sharePercent: null,
  shareCzk: null,
  selfEvaluation: null,
  peerFeedback: null,
  atp: null,
  premotorola: EMPTY_PREMOTOROLA,
  linkedEssayCount: 0,
  postmotorolaCount: 0,
}

describe("memberCardProgress", () => {
  it("lists every part of an empty card as missing, Premotorola included", () => {
    expect(memberCardProgress(EMPTY)).toEqual({
      filled: 0,
      total: 7,
      missing: [
        "Role v projektu",
        "Popis role",
        "Premotorola",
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

  it("counts ATP as done by a linked essay alone", () => {
    expect(memberCardProgress({ ...EMPTY, linkedEssayCount: 1 }).missing).not.toContain("ATP projektu")
  })
})

describe("isPremotorolaDone", () => {
  it("needs the learning goal and the success criteria", () => {
    expect(isPremotorolaDone({ ...EMPTY_PREMOTOROLA, learningGoals: "Vyjednávat" })).toBe(false)
    expect(isPremotorolaDone({ ...EMPTY_PREMOTOROLA, learningGoals: "Vyjednávat", successCriteria: "3 zakázky" })).toBe(true)
  })
})

describe("formatMissingParts", () => {
  it("lowercases labels but keeps acronyms and Premotorola", () => {
    expect(formatMissingParts(["Popis role", "Premotorola", "ATP projektu"])).toBe(
      "Chybí: popis role, Premotorola, ATP projektu.",
    )
  })
})
