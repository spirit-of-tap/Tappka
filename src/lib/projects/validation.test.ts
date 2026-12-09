import { describe, expect, it } from "vitest"

import { PROJECT_MESSAGES } from "./constants"
import { memberCardSchema, normalizeUrl, projectFormSchema } from "./validation"

const TEAM_ID = "4bc61b18-310b-48fc-808e-73f161b42c57"

function projectForm(overrides: Record<string, string> = {}) {
  return {
    name: "Ilma Studio",
    description: "",
    accounting_team_id: TEAM_ID,
    started_on: "",
    ended_on: "",
    revenue_czk: "",
    website_url: "",
    instagram_url: "",
    facebook_url: "",
    linkedin_url: "",
    tiktok_url: "",
    ...overrides,
  }
}

describe("normalizeUrl", () => {
  it("adds https to a bare domain and keeps full URLs", () => {
    expect(normalizeUrl("ilmastudio.cz")).toBe("https://ilmastudio.cz")
    expect(normalizeUrl("http://instagram.com/ilma/")).toBe("http://instagram.com/ilma")
  })

  it("rejects things that are not web addresses", () => {
    expect(normalizeUrl("ilma studio")).toBeNull()
    expect(normalizeUrl("javascript:alert(1)")).toBeNull()
    expect(normalizeUrl("")).toBeNull()
  })
})

describe("projectFormSchema", () => {
  it("turns typed strings into column values", () => {
    const result = projectFormSchema.parse(
      projectForm({ revenue_czk: "245 000", website_url: "ilmastudio.cz", started_on: "2026-09-01", description: "  " }),
    )
    expect(result).toMatchObject({
      revenue_czk: 245000,
      website_url: "https://ilmastudio.cz",
      started_on: "2026-09-01",
      ended_on: null,
      description: null,
      instagram_url: null,
    })
  })

  it("rejects an end before the start, a bad link and a negative or fractional revenue", () => {
    const result = projectFormSchema.safeParse(
      projectForm({ started_on: "2026-09-01", ended_on: "2026-08-01", website_url: "ilma studio", revenue_czk: "12,5" }),
    )
    expect(result.success).toBe(false)
    const messages = result.error?.issues.map((issue) => issue.message)
    expect(messages).toEqual(
      expect.arrayContaining([PROJECT_MESSAGES.invalidUrl, PROJECT_MESSAGES.invalidCzk]),
    )
  })

  it("requires a name and an accounting team", () => {
    const result = projectFormSchema.safeParse(projectForm({ name: "  ", accounting_team_id: "" }))
    expect(result.error?.issues.map((issue) => issue.message)).toEqual(
      expect.arrayContaining([PROJECT_MESSAGES.nameRequired, PROJECT_MESSAGES.accountingTeamRequired]),
    )
  })
})

describe("memberCardSchema", () => {
  const empty = {
    role: "",
    role_description: "",
    share_percent: "",
    share_czk: "",
    self_evaluation: "",
    peer_feedback: "",
    atp: "",
  }

  it("parses a Czech decimal percentage and spaced Kč", () => {
    expect(memberCardSchema.parse({ ...empty, share_percent: "33,5 %", share_czk: "30 000 Kč" })).toMatchObject({
      share_percent: 33.5,
      share_czk: 30000,
      role: null,
    })
  })

  it("rejects a share over 100 %", () => {
    expect(memberCardSchema.safeParse({ ...empty, share_percent: "120" }).success).toBe(false)
  })
})
