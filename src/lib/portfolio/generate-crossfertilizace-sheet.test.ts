import { describe, expect, it } from "vitest"

import type { CrossRow } from "@/lib/crossfertilizations/types"

import {
  CROSS_SHEET_CAPACITY,
  patchCrossfertilizaceSheetXml,
  toPortfolioCrossRows,
} from "./generate-crossfertilizace-sheet"
import type { PortfolioCrossRow } from "./types"

const FIRST_ROW = 9
const LAST_ROW = 30

/** A minimal Crossfertilizace sheet shaped like the official template. */
function templateXml(): string {
  const header =
    `<row r="8" spans="1:10"><c r="B8" s="7" t="s"><v>196</v></c><c r="I8" s="9" t="s"><v>203</v></c></row>`
  const dataRows = Array.from({ length: LAST_ROW - FIRST_ROW + 1 }, (_, i) => {
    const r = FIRST_ROW + i
    const cells = ["B", "C", "D", "E", "F", "G", "H", "I"].map((col) => `<c r="${col}${r}" s="10" t="s"><v>5</v></c>`)
    return `<row r="${r}" spans="1:9" ht="12.75"><c r="A${r}" s="42"><v>${i + 1}</v></c>${cells.join("")}</row>`
  })
  return (
    `<worksheet><sheetData>` +
    `<row r="1" spans="1:10" ht="12.75"/>` +
    header +
    dataRows.join("") +
    `<row r="31" spans="1:9"><c r="B31" s="3" t="s"><v>99</v></c></row>` +
    `</sheetData></worksheet>`
  )
}

function rowXml(xml: string, rowNum: number): string {
  return xml.match(new RegExp(`<row r="${rowNum}"[^>]*>[\\s\\S]*?</row>`))?.[0] ?? ""
}

function cellText(xml: string, ref: string): string | null {
  const m = xml.match(new RegExp(`<c r="${ref}"[^>]*>(?:<is><t[^>]*>([\\s\\S]*?)</t></is>|<v>([^<]*)</v>)</c>`))
  return m ? (m[1] ?? m[2]) : null
}

const SAMPLE: PortfolioCrossRow = {
  kind: "Training Session",
  team: "Orion",
  dateTime: "15.12.2026 09:00–12:00",
  coach: "Jana Nováková",
  topic: "Vyjednávání",
  goal: "Naučit se vyjednávat",
  takeaway: "BATNA & <kotva>",
  learningContract: "Cíl 2",
}

describe("patchCrossfertilizaceSheetXml", () => {
  it("writes each cross into columns B–I starting at row 9", () => {
    const xml = patchCrossfertilizaceSheetXml(templateXml(), [SAMPLE])
    expect(cellText(xml, "B9")).toBe("Training Session")
    expect(cellText(xml, "C9")).toBe("Orion")
    expect(cellText(xml, "D9")).toBe("15.12.2026 09:00–12:00")
    expect(cellText(xml, "E9")).toBe("Jana Nováková")
    expect(cellText(xml, "F9")).toBe("Vyjednávání")
    expect(cellText(xml, "G9")).toBe("Naučit se vyjednávat")
    expect(cellText(xml, "I9")).toBe("Cíl 2")
  })

  it("escapes XML special characters", () => {
    const xml = patchCrossfertilizaceSheetXml(templateXml(), [SAMPLE])
    expect(cellText(xml, "H9")).toBe("BATNA &amp; &lt;kotva&gt;")
  })

  it("clears every remaining row, keeping its number and cell styles", () => {
    const xml = patchCrossfertilizaceSheetXml(templateXml(), [SAMPLE])
    const row = rowXml(xml, 10)
    expect(cellText(xml, "A10")).toBe("2")
    expect(row).toContain(`<c r="B10" s="10"/>`)
    expect(row).toContain(`<c r="I10" s="10"/>`)
    expect(cellText(xml, "B30")).toBeNull()
    expect(cellText(xml, "A30")).toBe("22")
  })

  it("leaves empty cells blank instead of writing empty strings", () => {
    const xml = patchCrossfertilizaceSheetXml(templateXml(), [{ ...SAMPLE, coach: "" }])
    expect(rowXml(xml, 9)).toContain(`<c r="E9" s="10"/>`)
  })

  it("does not touch the header or rows below the table", () => {
    const original = templateXml()
    const xml = patchCrossfertilizaceSheetXml(original, [SAMPLE])
    expect(rowXml(xml, 8)).toBe(rowXml(original, 8))
    expect(rowXml(xml, 31)).toBe(rowXml(original, 31))
  })

  it("marks the sheet as filled from Tappka in row 1", () => {
    const xml = patchCrossfertilizaceSheetXml(templateXml(), [])
    expect(cellText(xml, "B1")).toMatch(/^Vyplněno automaticky z Tappky · \d{2}\. ?\d{2}\. ?\d{4}$/)
  })

  it("writes at most the template's 22 rows", () => {
    const many = Array.from({ length: CROSS_SHEET_CAPACITY + 3 }, (_, i) => ({ ...SAMPLE, topic: `Cross ${i + 1}` }))
    const xml = patchCrossfertilizaceSheetXml(templateXml(), many)
    expect(CROSS_SHEET_CAPACITY).toBe(22)
    expect(cellText(xml, "F30")).toBe("Cross 22")
    expect(xml).not.toContain("Cross 23")
  })
})

describe("toPortfolioCrossRows", () => {
  function cross(overrides: Partial<CrossRow>): CrossRow {
    return {
      key: "k",
      entryId: null,
      trainingSessionId: "ts",
      kind: "training_session",
      hostTeam: "Orion",
      startsAt: "2026-12-15T08:00:00+00:00",
      endsAt: "2026-12-15T11:00:00+00:00",
      topic: "Vyjednávání",
      coach: null,
      goal: null,
      takeaway: null,
      learningContractLink: null,
      ...overrides,
    }
  }

  it("orders crosses from the oldest so numbering follows the semester", () => {
    const rows = toPortfolioCrossRows([
      cross({ topic: "Novější", startsAt: "2026-12-15T08:00:00+00:00" }),
      cross({ topic: "Starší", startsAt: "2026-10-01T08:00:00+00:00", endsAt: null }),
    ])
    expect(rows.map((r) => r.topic)).toEqual(["Starší", "Novější"])
  })

  it("maps labels, Prague time and missing values to sheet text", () => {
    const [row] = toPortfolioCrossRows([
      cross({ kind: "tap_spirit", hostTeam: null, coach: "Jana", takeaway: "Hodně", learningContractLink: "Cíl 1" }),
    ])
    expect(row).toEqual({
      kind: "TAP Spirit",
      team: "",
      dateTime: "15.12.2026 09:00–12:00",
      coach: "Jana",
      topic: "Vyjednávání",
      goal: "",
      takeaway: "Hodně",
      learningContract: "Cíl 1",
    })
  })
})
