import { describe, expect, it, vi } from "vitest"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import type { Crossfertilization, JoinedCrossSession } from "@/lib/crossfertilizations/types"

import { MISSING_REFLECTION_LABEL } from "./cross-row"
import { CrossfertilizationsView } from "./crossfertilizations-view"

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("@/lib/supabase/client", () => ({ createClient: vi.fn() }))

const NOW = new Date("2026-12-28T12:00:00Z")

const FINISHED_TS: JoinedCrossSession = {
  id: "ts-1",
  topic: "Jaká je naše vize",
  starts_at: "2026-12-10T09:00:00Z",
  ends_at: "2026-12-10T12:00:00Z",
  cancelled_at: null,
  team: { name: "Komunita" },
}

const MANUAL: Crossfertilization = {
  id: "entry-1",
  profile_id: "p1",
  training_session_id: null,
  kind: "tap_spirit",
  host_team: "Komunita",
  starts_at: "2026-12-02T11:00:00Z",
  ends_at: "2026-12-02T12:00:00Z",
  coach: "Milan Čáp",
  topic: "Inovace",
  goal: null,
  takeaway: "Nový letáček",
  learning_contract_link: "Představenstvo",
  created_at: "2026-12-02T13:00:00Z",
  updated_at: "2026-12-02T13:00:00Z",
}

function renderView(sessions: JoinedCrossSession[], entries: Crossfertilization[]) {
  return render(<CrossfertilizationsView sessions={sessions} entries={entries} profileId="p1" now={NOW} />)
}

describe("CrossfertilizationsView", () => {
  it("lists a finished TS cross on its own and asks for its reflection", () => {
    renderView([FINISHED_TS], [])

    const row = screen.getByRole("button", { name: /Jaká je naše vize/ }).parentElement!
    expect(within(row).getByText(MISSING_REFLECTION_LABEL)).toBeInTheDocument()
    expect(screen.getByText(/Training Session · Komunita/)).toBeInTheDocument()
  })

  it("shows manual crosses next to TS crosses, without the reminder once reflected", () => {
    renderView([FINISHED_TS], [MANUAL])

    const manual = screen.getByRole("button", { name: /Inovace/ }).parentElement!
    expect(within(manual).queryByText(MISSING_REFLECTION_LABEL)).not.toBeInTheDocument()
    expect(screen.getByText(/TAP Spirit · Komunita/)).toBeInTheDocument()
  })

  it("expands a cross to show what the student wrote", async () => {
    const user = userEvent.setup()
    renderView([], [MANUAL])

    await user.click(screen.getByRole("button", { name: /Inovace/ }))

    expect(screen.getByText("Nový letáček")).toBeInTheDocument()
    expect(screen.getByText("Představenstvo")).toBeInTheDocument()
  })

  it("explains how crosses get in when there are none", () => {
    renderView([], [])

    expect(screen.getByText("Zatím žádné crossy")).toBeInTheDocument()
    expect(screen.getByText(/po TS se tu objeví sám/)).toBeInTheDocument()
  })
})
