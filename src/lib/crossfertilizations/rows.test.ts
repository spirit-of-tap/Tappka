import { describe, expect, it } from "vitest"

import { buildCrossRows, formatCrossDateTime, needsReflection } from "./rows"
import type { Crossfertilization, JoinedCrossSession } from "./types"

const NOW = new Date("2026-12-28T12:00:00Z")

function session(overrides: Partial<JoinedCrossSession> = {}): JoinedCrossSession {
  return {
    id: "ts-1",
    topic: "Jaká je naše vize",
    starts_at: "2026-10-27T09:00:00Z",
    ends_at: "2026-10-27T12:00:00Z",
    cancelled_at: null,
    team: { name: "Komunita" },
    ...overrides,
  }
}

function entry(overrides: Partial<Crossfertilization> = {}): Crossfertilization {
  return {
    id: "entry-1",
    profile_id: "me",
    training_session_id: null,
    kind: "tap_spirit",
    host_team: "Komunita",
    starts_at: "2026-12-02T11:00:00Z",
    ends_at: "2026-12-02T12:00:00Z",
    coach: "Milan Čáp",
    topic: "Inovace",
    goal: null,
    takeaway: null,
    learning_contract_link: null,
    created_at: "2026-12-02T13:00:00Z",
    updated_at: "2026-12-02T13:00:00Z",
    ...overrides,
  }
}

describe("buildCrossRows", () => {
  it("turns a finished TS the student joined into a Training Session cross", () => {
    const [row] = buildCrossRows([session()], [], NOW)

    expect(row).toMatchObject({
      key: "ts-1",
      entryId: null,
      trainingSessionId: "ts-1",
      kind: "training_session",
      hostTeam: "Komunita",
      startsAt: "2026-10-27T09:00:00Z",
      endsAt: "2026-10-27T12:00:00Z",
      topic: "Jaká je naše vize",
      takeaway: null,
    })
  })

  it("leaves out TS that have not ended yet or were cancelled", () => {
    const rows = buildCrossRows(
      [
        session({ id: "future", starts_at: "2027-01-05T09:00:00Z", ends_at: "2027-01-05T12:00:00Z" }),
        session({ id: "running", starts_at: "2026-12-28T11:00:00Z", ends_at: "2026-12-28T13:00:00Z" }),
        session({ id: "cancelled", cancelled_at: "2026-10-20T10:00:00Z" }),
      ],
      [],
      NOW,
    )

    expect(rows).toEqual([])
  })

  it("adds what the student wrote to the TS cross but keeps team, date and topic from the TS", () => {
    const [row] = buildCrossRows(
      [session()],
      [
        entry({
          id: "entry-ts",
          training_session_id: "ts-1",
          kind: "training_session",
          host_team: "Stale name",
          topic: "Stale topic",
          takeaway: "Nová metoda pro velký dialog",
          learning_contract_link: "Facilitace",
        }),
      ],
      NOW,
    )

    expect(row).toMatchObject({
      key: "ts-1",
      entryId: "entry-ts",
      hostTeam: "Komunita",
      topic: "Jaká je naše vize",
      takeaway: "Nová metoda pro velký dialog",
      learningContractLink: "Facilitace",
    })
  })

  it("shows manual crosses with their own fields", () => {
    const [row] = buildCrossRows([], [entry()], NOW)

    expect(row).toMatchObject({
      key: "entry-1",
      entryId: "entry-1",
      trainingSessionId: null,
      kind: "tap_spirit",
      hostTeam: "Komunita",
      coach: "Milan Čáp",
      topic: "Inovace",
    })
  })

  it("hides a saved TS cross whose TS is no longer a finished, joined one", () => {
    const rows = buildCrossRows([], [entry({ training_session_id: "gone", starts_at: null })], NOW)

    expect(rows).toEqual([])
  })

  it("sorts newest first across TS and manual crosses", () => {
    const rows = buildCrossRows(
      [session({ id: "october" })],
      [entry({ id: "december" }), entry({ id: "september", starts_at: "2026-09-15T08:00:00Z", ends_at: null })],
      NOW,
    )

    expect(rows.map((r) => r.key)).toEqual(["december", "october", "september"])
  })
})

describe("needsReflection", () => {
  it("asks for the takeaway and the Learning Contract link", () => {
    const [row] = buildCrossRows([session()], [], NOW)

    expect(needsReflection(row)).toBe(true)
    expect(needsReflection({ ...row, takeaway: "Něco", learningContractLink: "  " })).toBe(true)
    expect(needsReflection({ ...row, takeaway: "Něco", learningContractLink: "Facilitace" })).toBe(false)
  })
})

describe("formatCrossDateTime", () => {
  it("writes the date and time range like the portfolio sheet, in Prague time", () => {
    expect(formatCrossDateTime("2026-10-27T09:00:00Z", "2026-10-27T12:00:00Z")).toBe("27.10.2026 10:00–13:00")
  })

  it("writes only the start when there is no end", () => {
    expect(formatCrossDateTime("2026-12-02T11:00:00Z", null)).toBe("2.12.2026 12:00")
  })
})
