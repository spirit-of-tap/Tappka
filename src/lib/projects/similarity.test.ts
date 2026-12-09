import { describe, expect, it } from "vitest"

import { findProjectByName, findSimilarProjects, normalizeProjectName, projectNameSimilarity } from "./similarity"

const PROJECTS = [
  { id: "1", name: "Ilma Studio" },
  { id: "2", name: "Kafe na kolech" },
  { id: "3", name: "Fellaship" },
  { id: "4", name: "Tappka" },
]

describe("normalizeProjectName", () => {
  it("drops case, diacritics and punctuation", () => {
    expect(normalizeProjectName("  Ilma-Studio s.r.o. ")).toBe("ilma studio s r o")
    expect(normalizeProjectName("Kafe na kolečkách")).toBe("kafe na koleckach")
  })
})

describe("projectNameSimilarity", () => {
  it("is 1 for the same name written differently", () => {
    expect(projectNameSimilarity("ILMA studio", "Ilma Studio")).toBe(1)
  })

  it("treats a name contained in another as a strong match", () => {
    expect(projectNameSimilarity("Ilma", "Ilma Studio")).toBeGreaterThanOrEqual(0.8)
  })

  it("scores unrelated names low", () => {
    expect(projectNameSimilarity("Tappka", "Kafe na kolech")).toBeLessThan(0.2)
  })
})

describe("findSimilarProjects", () => {
  it("offers look-alikes best first, typos included", () => {
    expect(findSimilarProjects("ilma studjo", PROJECTS).map((project) => project.id)).toEqual(["1"])
    expect(findSimilarProjects("kafe", PROJECTS).map((project) => project.id)).toEqual(["2"])
  })

  it("offers nothing for a too short or unrelated query", () => {
    expect(findSimilarProjects("k", PROJECTS)).toEqual([])
    expect(findSimilarProjects("Zahradnictví", PROJECTS)).toEqual([])
  })
})

describe("findProjectByName", () => {
  it("uses the DB uniqueness rule (trimmed, case-insensitive)", () => {
    expect(findProjectByName("  tappka ", PROJECTS)?.id).toBe("4")
    expect(findProjectByName("Tapka", PROJECTS)).toBeUndefined()
  })
})
