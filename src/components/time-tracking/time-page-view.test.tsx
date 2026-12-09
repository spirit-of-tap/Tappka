import { beforeEach, describe, expect, it, vi } from "vitest"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import type { TagCatalog, TimeEntryWithTag, TimeTag } from "@/lib/time-tracking/types"
import { type DateKeyRange, presetRange, rangeToInstants } from "@/lib/time-tracking/date-range"

import { TimePageView } from "./time-page-view"

const replace = vi.fn()
let searchParams = new URLSearchParams()

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), replace, push: vi.fn() }),
  usePathname: () => "/cas",
  useSearchParams: () => searchParams,
}))

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}))

// Friday 2026-09-25 14:00 Prague; week Mon 21. 9. – Sun 27. 9.
const NOW = new Date("2026-09-25T12:00:00Z")
const TODAY_KEY = "2026-09-25"
const WEEK = presetRange("this-week", TODAY_KEY)
const PROFILE_ID = "p1"

const READING_TAG: TimeTag = {
  id: "t-book",
  name: "Čtení",
  direction: "reading",
  team_id: null,
  system_key: "reading",
  project_id: null,
  created_by_profile_id: null,
  updated_by_profile_id: null,
  created_at: "2026-09-01T00:00:00Z",
  updated_at: "2026-09-01T00:00:00Z",
}
const TAG_CATALOG: TagCatalog = { tags: [READING_TAG], selectedTagIds: [], newTagCount: 0 }

let seq = 0
function makeEntry(overrides: Partial<TimeEntryWithTag>): TimeEntryWithTag {
  seq += 1
  return {
    id: `e${seq}`,
    profile_id: PROFILE_ID,
    created_by_profile_id: PROFILE_ID,
    updated_by_profile_id: PROFILE_ID,
    attendance_id: null,
    direction: "training",
    source: "manual",
    title: null,
    tag_id: null,
    tag: null,
    started_at: "2026-09-22T08:00:00Z",
    ended_at: "2026-09-22T09:00:00Z",
    duration_ms: 3_600_000,
    created_at: "2026-09-22T09:00:00Z",
    updated_at: "2026-09-22T09:00:00Z",
    ...overrides,
  }
}

const MONDAY_TRAINING = makeEntry({
  title: "Training Session",
  direction: "training",
  source: "attendance",
  started_at: "2026-09-21T07:00:00Z",
  ended_at: "2026-09-21T11:00:00Z",
  duration_ms: 4 * 3_600_000,
})
const WEDNESDAY_READING = makeEntry({
  title: "Lean Startup",
  direction: "reading",
  tag_id: "t-book",
  tag: { id: "t-book", name: "Čtení", direction: "reading" },
  started_at: "2026-09-23T16:00:00Z",
  ended_at: "2026-09-23T17:30:00Z",
  duration_ms: 90 * 60_000,
})
const WEDNESDAY_PRACTISE = makeEntry({
  title: "Stánek",
  direction: "practise",
  started_at: "2026-09-23T08:00:00Z",
  ended_at: "2026-09-23T10:00:00Z",
  duration_ms: 2 * 3_600_000,
})
const RUNNING = makeEntry({
  title: "Běžící práce",
  direction: "practise",
  source: "timer",
  started_at: "2026-09-25T11:30:00Z",
  ended_at: null,
  duration_ms: null,
})

function renderView(entries: TimeEntryWithTag[], range: DateKeyRange = WEEK) {
  return render(
    <TimePageView
      entries={entries}
      tagCatalog={TAG_CATALOG}
      range={range}
      instants={rangeToInstants(range)}
      todayKey={TODAY_KEY}
      now={NOW}
      profileId={PROFILE_ID}
    />,
  )
}

describe("TimePageView", () => {
  beforeEach(() => {
    replace.mockReset()
    searchParams = new URLSearchParams()
  })

  it("shows the empty state", () => {
    renderView([])

    expect(screen.getByText("Zatím žádný záznam. Spusť časomíru nebo zapiš čas ručně.")).toBeInTheDocument()
    expect(screen.getByText("0 záznamů")).toBeInTheDocument()
  })

  it("groups entries by day, newest day first, with the running timer pinned on top", () => {
    renderView([RUNNING, WEDNESDAY_READING, WEDNESDAY_PRACTISE, MONDAY_TRAINING])

    const headings = screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)
    expect(headings).toEqual(["středa 23. 9.", "pondělí 21. 9."])

    const labels = screen
      .getAllByText(/Běžící práce|Lean Startup|Stánek|Training Session/)
      .map((element) => element.textContent)
    expect(labels).toEqual(["Běžící práce", "Lean Startup", "Stánek", "Training Session"])

    // Running for 30 min at NOW.
    expect(screen.getByText("00:30:00")).toBeInTheDocument()
    expect(screen.getByText("z docházky")).toBeInTheDocument()
    expect(screen.getByText("4 záznamy")).toBeInTheDocument()
  })

  it("sums the week per direction including the running timer", () => {
    renderView([RUNNING, WEDNESDAY_READING, WEDNESDAY_PRACTISE, MONDAY_TRAINING])

    expect(screen.getByTestId("direction-total-training")).toHaveTextContent("4")
    expect(screen.getByTestId("direction-total-reading")).toHaveTextContent("1,5")
    expect(screen.getByTestId("direction-total-practise")).toHaveTextContent("2,5")
  })

  it("filters by direction and tag from the URL", () => {
    searchParams = new URLSearchParams("direction=reading&tag=t-book")
    renderView([WEDNESDAY_READING, WEDNESDAY_PRACTISE, MONDAY_TRAINING])

    expect(screen.getByText("Lean Startup")).toBeInTheDocument()
    expect(screen.queryByText("Stánek")).not.toBeInTheDocument()
    expect(screen.queryByText("Training Session")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Reading" })).toHaveAttribute("aria-pressed", "true")
  })

  it("shows a reset when nothing matches the filter", async () => {
    searchParams = new URLSearchParams("from=2026-09-14&to=2026-09-20&direction=reading")
    const user = userEvent.setup()
    renderView([MONDAY_TRAINING])

    expect(screen.getByText("Nic neodpovídá filtru")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Zrušit filtry" }))
    expect(replace).toHaveBeenCalledWith("/cas?from=2026-09-14&to=2026-09-20", { scroll: false })
  })

  it("toggles a direction chip in the URL and keeps the range params", async () => {
    searchParams = new URLSearchParams("from=2026-09-14&to=2026-09-20")
    const user = userEvent.setup()
    renderView([MONDAY_TRAINING])

    const filters = screen.getByRole("group", { name: "Filtry" })
    await user.click(within(filters).getByRole("button", { name: "Practise" }))

    expect(replace).toHaveBeenCalledWith("/cas?from=2026-09-14&to=2026-09-20&direction=practise", { scroll: false })
  })

  it("shows the remaining time and the top direction in the hero", () => {
    renderView([MONDAY_TRAINING, WEDNESDAY_PRACTISE])

    expect(screen.getByText(/Zbývá 34\s*h/)).toBeInTheDocument()
    expect(screen.getByText("Nejvíc dáváš do směru Training.")).toBeInTheDocument()
    expect(screen.getByRole("list", { name: "Čas po dnech" })).toBeInTheDocument()
  })

  it("hides the day chart for ranges over two weeks", () => {
    renderView([MONDAY_TRAINING], presetRange("this-month", TODAY_KEY))

    expect(screen.queryByRole("list", { name: "Čas po dnech" })).not.toBeInTheDocument()
  })

  it("labels the weekly goal with the preset name", () => {
    renderView([MONDAY_TRAINING])

    expect(screen.getByRole("progressbar", { name: "Tento týden" })).toHaveAttribute("aria-valuemax", "40")
  })

  it("scales the goal to the selected range", () => {
    renderView([MONDAY_TRAINING], presetRange("this-month", TODAY_KEY))

    // September has 30 days: 40 h × 30 / 7 ≈ 171,4 h.
    expect(screen.getByRole("progressbar", { name: "Tento měsíc" })).toHaveAttribute("aria-valuemax", "171.4")
  })

  it("uses the date label for a custom range", () => {
    renderView([MONDAY_TRAINING], { from: "2026-09-21", to: "2026-09-23" })

    expect(screen.getByRole("progressbar", { name: "21.–23. 9. 2026" })).toHaveAttribute("aria-valuemax", "17.1")
    expect(screen.getByRole("button", { name: "Období: 21.–23. 9. 2026" })).toBeInTheDocument()
  })
})
