import { act, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { ARTIFACT_MESSAGE } from "@/lib/training-sessions/interactive/protocol"

import { InteractivePreparationView } from "./interactive-preparation-view"

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const ONDREJ = { key: "ondrej-kulhavy", name: "Ondřej Kulhavý", firstName: "Ondřej", role: "facilitace" as const }
const ADAM = { key: "adam-ryba", name: "Adam Ryba", firstName: "Adam", role: "cross" as const }

function renderView() {
  render(
    <InteractivePreparationView sessionId="s1" html="<p>Stránka</p>" initialState={{}} viewer={ONDREJ} people={[ONDREJ, ADAM]} />,
  )
  return screen.getByTitle("Interaktivní příprava") as HTMLIFrameElement
}

describe("InteractivePreparationView people", () => {
  it("boots the page with the viewer and people, without full names", () => {
    const srcdoc = renderView().getAttribute("srcdoc") ?? ""
    expect(srcdoc).toContain('"key":"ondrej-kulhavy"')
    expect(srcdoc).toContain('"firstName":"Adam"')
    expect(srcdoc).not.toContain("Kulhavý")
    expect(srcdoc).not.toContain("Ryba")
  })

  it("shows the „Pro“ switcher only once the page says it is personalised", () => {
    const frame = renderView()
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument()
    expect(screen.getByText("Odpovědi se ukládají a vidíš je jen ty")).toBeInTheDocument()

    act(() => {
      window.dispatchEvent(new MessageEvent("message", { data: { type: ARTIFACT_MESSAGE.personalized }, source: frame.contentWindow }))
    })
    expect(screen.getByRole("combobox")).toHaveTextContent("Ondřej Kulhavý (ty)")
  })
})
