import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"

import type { TimeEntryWithTag } from "@/lib/time-tracking/types"

import { TimerProvider, useTimer } from "./timer-provider"
import { TimerShortcut, TIMER_SHORTCUT_PARAM, TIMER_SHORTCUT_VALUE } from "./timer-shortcut"

const replace = vi.fn()
let searchParams = new URLSearchParams()

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), replace }),
  usePathname: () => "/cas",
  useSearchParams: () => searchParams,
}))

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}))

const NOW = Date.parse("2026-09-24T10:00:00.000Z")

function entry(): TimeEntryWithTag {
  return {
    id: "00000000-0000-4000-8000-000000000001",
    profile_id: "00000000-0000-4000-8000-000000000002",
    direction: "reading",
    title: "Lean Startup",
    tag_id: null,
    tag: null,
    started_at: "2026-09-24T08:29:55.000Z",
    ended_at: null,
    duration_ms: null,
  } as TimeEntryWithTag
}

function SheetProbe() {
  const { sheet } = useTimer()
  return <output data-testid="sheet">{sheet ?? "none"}</output>
}

function renderShortcut(initialActive: TimeEntryWithTag | null) {
  return render(
    <TimerProvider initialActive={initialActive} canAccess serverNow={NOW}>
      <TimerShortcut />
      <SheetProbe />
    </TimerProvider>,
  )
}

describe("TimerShortcut", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval", "setTimeout", "clearTimeout"] })
    vi.setSystemTime(NOW)
    replace.mockClear()
    searchParams = new URLSearchParams(`${TIMER_SHORTCUT_PARAM}=${TIMER_SHORTCUT_VALUE}`)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("opens the start sheet when no timer runs and strips the param", () => {
    renderShortcut(null)
    expect(screen.getByTestId("sheet")).toHaveTextContent("start")
    expect(replace).toHaveBeenCalledWith("/cas", { scroll: false })
  })

  it("opens the stop sheet (running-timer detail) when a timer runs", () => {
    renderShortcut(entry())
    expect(screen.getByTestId("sheet")).toHaveTextContent("stop")
    expect(replace).toHaveBeenCalledWith("/cas", { scroll: false })
  })

  it("keeps other query params when stripping the shortcut param", () => {
    searchParams = new URLSearchParams(`from=2026-09-21&${TIMER_SHORTCUT_PARAM}=${TIMER_SHORTCUT_VALUE}`)
    renderShortcut(null)
    expect(replace).toHaveBeenCalledWith("/cas?from=2026-09-21", { scroll: false })
  })

  it("does nothing without the shortcut param", () => {
    searchParams = new URLSearchParams()
    renderShortcut(null)
    expect(screen.getByTestId("sheet")).toHaveTextContent("none")
    expect(replace).not.toHaveBeenCalled()
  })
})
