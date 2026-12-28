import { describe, expect, it, vi, beforeEach } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import type { CrossRow } from "@/lib/crossfertilizations/types"

import { CrossForm } from "./cross-form"

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const insert = vi.fn()
const update = vi.fn()
const SAVED = { id: "saved" }

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    from: () => ({
      insert: (...args: unknown[]) => {
        insert(...args)
        return { select: () => ({ single: async () => ({ data: SAVED, error: null }) }) }
      },
      update: (...args: unknown[]) => {
        update(...args)
        return { eq: () => ({ select: () => ({ single: async () => ({ data: SAVED, error: null }) }) }) }
      },
    }),
  }),
}))

const TS_ROW: CrossRow = {
  key: "ts-1",
  entryId: null,
  trainingSessionId: "ts-1",
  kind: "training_session",
  hostTeam: "Komunita",
  startsAt: "2026-10-27T09:00:00Z",
  endsAt: "2026-10-27T12:00:00Z",
  topic: "Jaká je naše vize",
  coach: null,
  goal: null,
  takeaway: null,
  learningContractLink: null,
}

beforeEach(() => {
  insert.mockClear()
  update.mockClear()
})

describe("CrossForm", () => {
  it("adds a manual cross with every portfolio column", async () => {
    const user = userEvent.setup()
    const onSuccess = vi.fn()
    render(<CrossForm profileId="p1" onSuccess={onSuccess} onCancel={() => {}} />)

    await user.click(screen.getByRole("combobox", { name: "Typ crossu" }))
    await user.click(screen.getByRole("option", { name: "TAP Spirit" }))
    await user.type(screen.getByLabelText("Tým"), "Komunita")
    // jsdom cannot type into datetime-local / time inputs reliably: set the values directly.
    fireEvent.change(screen.getByLabelText(/Datum a začátek/), { target: { value: "2026-12-02T12:00" } })
    fireEvent.change(screen.getByLabelText("Konec"), { target: { value: "13:00" } })
    await user.type(screen.getByLabelText(/Téma/), "Inovace")
    await user.type(screen.getByLabelText("Kouč:ka"), "Milan Čáp")
    await user.type(screen.getByLabelText("Co jsem si odnesl:a"), "Nový letáček")
    await user.click(screen.getByRole("button", { name: "Přidat cross" }))

    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        profile_id: "p1",
        kind: "tap_spirit",
        host_team: "Komunita",
        topic: "Inovace",
        coach: "Milan Čáp",
        takeaway: "Nový letáček",
        starts_at: new Date("2026-12-02T12:00").toISOString(),
        ends_at: new Date("2026-12-02T13:00").toISOString(),
      }),
    )
    expect(onSuccess).toHaveBeenCalledWith(SAVED)
  })

  it("asks for the date and topic of a manual cross before saving", async () => {
    const user = userEvent.setup()
    render(<CrossForm profileId="p1" onSuccess={vi.fn()} onCancel={() => {}} />)

    await user.click(screen.getByRole("button", { name: "Přidat cross" }))

    expect(screen.getByRole("alert")).toHaveTextContent("Zadej datum a čas crossu")
    expect(insert).not.toHaveBeenCalled()
  })

  it("on a TS cross shows the TS read-only and saves only the reflection, linked to the TS", async () => {
    const user = userEvent.setup()
    render(<CrossForm profileId="p1" row={TS_ROW} onSuccess={vi.fn()} onCancel={() => {}} />)

    expect(screen.getByText("Jaká je naše vize")).toBeInTheDocument()
    expect(screen.queryByLabelText(/Téma/)).not.toBeInTheDocument()

    await user.type(screen.getByLabelText("Propojení s Learning Contractem"), "Facilitace")
    await user.click(screen.getByRole("button", { name: "Uložit" }))

    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        profile_id: "p1",
        training_session_id: "ts-1",
        kind: "training_session",
        learning_contract_link: "Facilitace",
      }),
    )
    const [fields] = insert.mock.calls[0] as [Record<string, unknown>]
    expect(fields).not.toHaveProperty("topic")
    expect(fields).not.toHaveProperty("starts_at")
  })

  it("updates the saved row of a TS cross that already has a reflection", async () => {
    const user = userEvent.setup()
    render(
      <CrossForm
        profileId="p1"
        row={{ ...TS_ROW, entryId: "entry-1", takeaway: "Staré" }}
        onSuccess={vi.fn()}
        onCancel={() => {}}
      />,
    )

    await user.click(screen.getByRole("button", { name: "Uložit" }))

    expect(update).toHaveBeenCalledWith(expect.objectContaining({ takeaway: "Staré" }))
    expect(insert).not.toHaveBeenCalled()
  })
})
