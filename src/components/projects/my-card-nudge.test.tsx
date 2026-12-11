import { describe, expect, it } from "vitest"

import { EMPTY_PREMOTOROLA, type MemberCardFields } from "@/lib/projects/card-progress"

import { nextLearningStep } from "./my-card-nudge"

const TODAY = new Date("2026-12-09T10:00:00Z")
const COMPLETE: MemberCardFields = {
  role: "Finance",
  roleDescription: "Rozpočet",
  sharePercent: "25",
  shareCzk: null,
  selfEvaluation: "Dobře",
  peerFeedback: "Spolehlivost",
  atp: null,
  premotorola: { ...EMPTY_PREMOTOROLA, learningGoals: "Cash flow", successCriteria: "Plán na rok" },
  linkedEssayCount: 1,
  postmotorolaCount: 1,
}

describe("nextLearningStep", () => {
  it("starts with the Premotorola", () => {
    expect(nextLearningStep({ ...COMPLETE, premotorola: EMPTY_PREMOTOROLA }, null, TODAY).title).toBe("Začni Premotorolou")
  })

  it("then asks for the rest of the card", () => {
    expect(nextLearningStep({ ...COMPLETE, role: null }, null, TODAY).title).toBe("Doplň svoji kartu projektu")
  })

  it("then asks for a Postmotorola when there is none or the last one is old", () => {
    expect(nextLearningStep(COMPLETE, null, TODAY).title).toBe("Napiš první Postmotorolu")
    expect(nextLearningStep(COMPLETE, "2026-09-01", TODAY).title).toBe("Je čas na Postmotorolu")
    expect(nextLearningStep(COMPLETE, "2026-11-30", TODAY).done).toBe(true)
  })
})
