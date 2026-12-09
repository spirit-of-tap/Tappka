import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import type { TagCatalog, TimeDirection, TimeTag } from "@/lib/time-tracking/types"

import { NO_TAG_SELECTION, TagCombobox, newTagsLabel, type TagSelection } from "./tag-combobox"
import * as useMobileModule from "@/hooks/use-mobile"

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}))

// cmdk measures items with scrollIntoView, which jsdom lacks.
Element.prototype.scrollIntoView = vi.fn()

const TEAM_ID = "team-1"

function tag(id: string, name: string, direction: TimeDirection, teamId: string | null = TEAM_ID): TimeTag {
  return {
    id,
    name,
    direction,
    team_id: teamId,
    system_key: teamId === null ? id : null,
    project_id: null,
    created_by_profile_id: teamId === null ? null : "p1",
    updated_by_profile_id: teamId === null ? null : "p1",
    created_at: "2026-09-01T00:00:00Z",
    updated_at: "2026-09-01T00:00:00Z",
  }
}

const TS = { ...tag("t-ts", "TS", "training", null), system_key: "training_session" }
const ESSAY = tag("t-essay", "Esej", "reading", null)
const READING = { ...tag("t-reading", "Čtení", "reading", null), system_key: "reading" }
const FELLA_PRACTISE = tag("t-fella-practise", "fellaship", "practise")
// A project the person is a member of: the catalog only holds their own projects' tags.
const FELLA_PROJECT = { ...tag("t-fella-project", "fellaship", "project"), team_id: null, project_id: "pr-fella" }
const HIDDEN_PRACTISE = tag("t-tappka", "Tappka", "practise")

function catalog(overrides: Partial<TagCatalog> = {}): TagCatalog {
  return {
    tags: [ESSAY, FELLA_PRACTISE, FELLA_PROJECT, HIDDEN_PRACTISE, READING, TS],
    selectedTagIds: [FELLA_PRACTISE.id],
    newTagCount: 0,
    ...overrides,
  }
}

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal("fetch", fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function renderCombobox(
  direction: TimeDirection | null,
  value: string | TagSelection | null = null,
  initial = catalog(),
) {
  const onChange = vi.fn()
  const user = userEvent.setup()
  const selection: TagSelection =
    value === null ? NO_TAG_SELECTION : typeof value === "string" ? { tagId: value, newTagName: null } : value
  render(
    <>
      <TagCombobox value={selection} direction={direction} onChange={onChange} initialCatalog={initial} />
      <button type="button">mimo</button>
    </>,
  )
  return { onChange, user }
}

describe("TagCombobox", () => {
  it("is disabled until a direction is chosen", () => {
    renderCombobox(null)
    const trigger = screen.getByRole("combobox")
    expect(trigger).toBeDisabled()
    expect(trigger).toHaveTextContent("Nejdřív vyber směr")
  })

  it("offers only the fixed tags for Reading, without „Bez tagu“ or creating", async () => {
    const { user } = renderCombobox("reading")
    expect(screen.getByRole("combobox")).toHaveTextContent("Vyber tag")
    await user.click(screen.getByRole("combobox"))

    expect(screen.getByRole("option", { name: "Čtení" })).toBeInTheDocument()
    expect(screen.getByRole("option", { name: "Esej" })).toBeInTheDocument()
    expect(screen.queryByRole("option", { name: "Bez tagu" })).not.toBeInTheDocument()
    expect(screen.queryByRole("option", { name: "fellaship" })).not.toBeInTheDocument()

    await user.type(screen.getByLabelText("Hledat tag"), "Kniha")
    expect(screen.queryByText(/Vytvořit tag/)).not.toBeInTheDocument()
  })

  it("pre-selects the most common fixed tag for Training and Reading", () => {
    const { onChange } = renderCombobox("training")
    expect(onChange).toHaveBeenCalledWith({ tagId: TS.id, newTagName: null })
  })

  it("offers only shown team tags for Practise", async () => {
    const { user } = renderCombobox("practise")
    await user.click(screen.getByRole("combobox"))

    expect(screen.getByRole("option", { name: "Bez tagu" })).toBeInTheDocument()
    expect(screen.getByRole("option", { name: "fellaship" })).toBeInTheDocument()
    expect(screen.queryByRole("option", { name: "Tappka" })).not.toBeInTheDocument()
  })

  it("offers the person's projects for Projekt with a link to Projekty", async () => {
    const { user } = renderCombobox("project")
    await user.click(screen.getByRole("combobox"))

    expect(screen.getByRole("option", { name: "fellaship" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /Připojit se k projektu/ })).toHaveAttribute("href", "/projekty")
  })

  it("keeps a hidden tag listed when the entry already uses it", async () => {
    const { user } = renderCombobox("practise", HIDDEN_PRACTISE.id)
    expect(screen.getByRole("combobox")).toHaveTextContent("Tappka")
    await user.click(screen.getByRole("combobox"))

    expect(screen.getByRole("option", { name: "Tappka" })).toBeInTheDocument()
  })

  it("selects the tag of the matching direction when names repeat", async () => {
    const { onChange, user } = renderCombobox("project")
    await user.click(screen.getByRole("combobox"))
    await user.click(screen.getByRole("option", { name: "fellaship" }))

    expect(onChange).toHaveBeenCalledWith({ tagId: FELLA_PROJECT.id, newTagName: null })
  })

  it("keeps a new tag name as a draft without creating it", async () => {
    const { onChange, user } = renderCombobox("project")

    await user.click(screen.getByRole("combobox"))
    await user.type(screen.getByLabelText("Hledat nebo založit projekt"), "Kavárna")
    await user.click(screen.getByText("Nový projekt „Kavárna“"))

    expect(onChange).toHaveBeenLastCalledWith({ tagId: null, newTagName: "Kavárna" })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("keeps a typed name as a draft when clicking away", async () => {
    const { onChange, user } = renderCombobox("practise")

    await user.click(screen.getByRole("combobox"))
    await user.type(screen.getByLabelText("Hledat nebo vytvořit tag"), "Stánek")
    await user.keyboard("{Escape}")

    expect(onChange).toHaveBeenLastCalledWith({ tagId: null, newTagName: "Stánek" })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("picks an existing tag when the typed name matches it on clicking away", async () => {
    const { onChange, user } = renderCombobox("project")

    await user.click(screen.getByRole("combobox"))
    await user.type(screen.getByLabelText("Hledat nebo založit projekt"), " FELLASHIP ")
    await user.keyboard("{Escape}")

    expect(onChange).toHaveBeenLastCalledWith({ tagId: FELLA_PROJECT.id, newTagName: null })
  })

  it("shows a draft with a badge and reopens it for editing", async () => {
    const { user } = renderCombobox("project", { tagId: null, newTagName: "Kavarna" })
    const trigger = screen.getByRole("combobox")
    expect(trigger).toHaveTextContent("Kavarna")
    expect(trigger).toHaveTextContent("nový")

    await user.click(trigger)
    expect(screen.getByLabelText("Hledat nebo založit projekt")).toHaveValue("Kavarna")
  })

  it("shows a hidden team tag with the typed name instead of creating a duplicate", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ data: {} }), { status: 200 }))
    const { onChange, user } = renderCombobox("practise")

    await user.click(screen.getByRole("combobox"))
    await user.type(screen.getByLabelText("Hledat nebo vytvořit tag"), "tappka")
    expect(screen.queryByText(/Vytvořit tag/)).not.toBeInTheDocument()
    await user.click(screen.getByText("Zobrazit tag týmu „Tappka“"))

    await waitFor(() => expect(onChange).toHaveBeenCalledWith({ tagId: HIDDEN_PRACTISE.id, newTagName: null }))
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/time-tags/${HIDDEN_PRACTISE.id}/selection`,
      expect.objectContaining({ method: "PUT", body: JSON.stringify({ selected: true }) }),
    )
  })

  it("announces new team tags with a link to the settings and lets them be ignored", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ data: {} }), { status: 200 }))
    const { user } = renderCombobox("practise", null, catalog({ newTagCount: 3 }))
    await user.click(screen.getByRole("combobox"))

    expect(screen.getByRole("link", { name: "3 nové tagy" })).toHaveAttribute("href", "/settings/cas")
    await user.click(screen.getByRole("button", { name: "Ignorovat" }))

    expect(screen.queryByRole("link", { name: "3 nové tagy" })).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith("/api/time-tags/review", expect.objectContaining({ method: "POST" }))
  })

  it("does not announce new team tags for Training", async () => {
    const { user } = renderCombobox("training", null, catalog({ newTagCount: 3 }))
    await user.click(screen.getByRole("combobox"))

    expect(screen.getByRole("option", { name: "TS" })).toBeInTheDocument()
    expect(screen.queryByRole("link", { name: "3 nové tagy" })).not.toBeInTheDocument()
  })
})

describe("newTagsLabel", () => {
  it.each([
    [1, "1 nový tag"],
    [3, "3 nové tagy"],
    [5, "5 nových tagů"],
  ])("%i → %s", (count, label) => {
    expect(newTagsLabel(count)).toBe(label)
  })
})

describe("TagCombobox on mobile", () => {
  it("opens the options in a drawer and selects a tag", async () => {
    const isMobileSpy = vi.spyOn(useMobileModule, "useIsMobile").mockReturnValue(true)
    try {
      const { onChange, user } = renderCombobox("project")
      await user.click(screen.getByRole("combobox"))

      expect(screen.getByRole("dialog", { name: "Vybrat tag" })).toBeInTheDocument()
      expect(screen.getByRole("option", { name: "Bez tagu" })).toBeInTheDocument()

      await user.click(screen.getByRole("option", { name: "fellaship" }))
      expect(onChange).toHaveBeenCalledWith({ tagId: FELLA_PROJECT.id, newTagName: null })
    } finally {
      isMobileSpy.mockRestore()
    }
  })
})
