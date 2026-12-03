import { describe, expect, it } from "vitest"

import { buildAiPrompt, TAPPKA_PROMPT_VERSION } from "./ai-prompt"
import { CHECKLIST_SNIPPET } from "./checklist-snippet"

const PARTICIPANTS = {
  teamName: "Dev Tým",
  people: [
    { key: "ondrej-kulhavy", name: "Ondřej Kulhavý", firstName: "Ondřej", role: "facilitace" as const },
    { key: "jana-demo", name: "Jana Demo", firstName: "Jana", role: "tym" as const },
    { key: "adam-ryba", name: "Adam Ryba", firstName: "Adam", role: "cross" as const },
  ],
}

describe("buildAiPrompt", () => {
  const prompt = buildAiPrompt({ topic: "Zpětná vazba", participants: PARTICIPANTS })

  it("names the topic and lists everyone with their key and role", () => {
    expect(prompt).toContain("Téma TS: Zpětná vazba")
    expect(prompt).toContain("Tým Dev Tým a crossy")
    expect(prompt).toContain("- Ondřej Kulhavý – `ondrej-kulhavy` (facilitace)")
    expect(prompt).toContain("- Adam Ryba – `adam-ryba` (cross)")
    expect(prompt).toContain(`Tappka v${TAPPKA_PROMPT_VERSION}`)
  })

  it("says so when nobody is known yet", () => {
    const empty = buildAiPrompt({ topic: "X", participants: { teamName: null, people: [] } })
    expect(empty).toContain("- seznam zatím není k dispozici")
  })

  it("treats the page as custom content with memory, and the checklist as the standard block for tasks", () => {
    expect(prompt).toContain("Vlastní stránka na míru tématu")
    expect(prompt).toContain("**Paměť**")
    expect(prompt).toContain(CHECKLIST_SNIPPET)
    expect(prompt).toContain("uprav v něm jen pole `CHECKLIST`")
  })

  it("defines the per-person norm with Tappka's own switcher", () => {
    expect(prompt).toContain("window.tappka.viewer")
    expect(prompt).toContain("window.tappka.personalize()")
    expect(prompt).toContain("Vlastní přepínač nedělej")
    expect(prompt).toContain("Vždy měj obecnou verzi")
  })

  it("leaves out what the TS header shows and asks for a file, never a link", () => {
    expect(prompt).toContain("Nepiš cíl, harmonogram, místo ani čas")
    expect(prompt).toContain("Žádný odkaz na artefakt")
  })

  it("states the real limits and the theme tokens", () => {
    expect(prompt).toContain("do 512 KB")
    expect(prompt).toContain("do 100 KB")
    for (const token of ["background", "foreground", "card", "primary", "border", "radius"]) {
      expect(prompt).toContain(`--tappka-${token}`)
    }
  })
})
