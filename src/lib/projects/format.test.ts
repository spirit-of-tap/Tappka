import { describe, expect, it } from "vitest"

import { displayUrl, formatMemberCount, formatProjectPeriod, formatTrackedHours, isProjectRunning, projectInitials } from "./format"

describe("projects format", () => {
  it("formats tracked hours", () => {
    expect(formatTrackedHours(0)).toBe("0 h")
    expect(formatTrackedHours(20 * 60_000)).toBe("< 1 h")
    expect(formatTrackedHours(320 * 3_600_000)).toBe("320 h")
  })

  it("formats the project period by month", () => {
    expect(formatProjectPeriod("2025-09-15", null)).toBe("od září 2025")
    expect(formatProjectPeriod("2026-05-01", null)).toBe("od května 2026")
    expect(formatProjectPeriod(null, "2026-04-30")).toBe("do dubna 2026")
    expect(formatProjectPeriod("2025-09-01", "2026-05-31")).toBe("září 2025 – květen 2026")
    expect(formatProjectPeriod(null, null)).toBeNull()
  })

  it("knows whether a project still runs", () => {
    const today = new Date("2026-12-08T12:00:00Z")
    expect(isProjectRunning(null, today)).toBe(true)
    expect(isProjectRunning("2026-12-08", today)).toBe(true)
    expect(isProjectRunning("2026-11-30", today)).toBe(false)
  })

  it("uses neutral wording for people", () => {
    expect(formatMemberCount(1)).toBe("1 člověk")
    expect(formatMemberCount(3)).toBe("3 lidé")
    expect(formatMemberCount(5)).toBe("5 lidí")
  })

  it("shortens links and builds initials", () => {
    expect(displayUrl("https://www.ilmastudio.cz/")).toBe("ilmastudio.cz")
    expect(projectInitials("Ilma Studio s.r.o.")).toBe("IS")
    expect(projectInitials("tappka")).toBe("T")
  })
})
