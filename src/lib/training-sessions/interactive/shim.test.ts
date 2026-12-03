// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { ARTIFACT_MESSAGE } from "./protocol"
import { ARTIFACT_SHIM, BOOT_ELEMENT_ID } from "./shim"
import { PREPARATION_STATE_LIMITS } from "./state"

interface ShimWindow {
  tappka: { version: number; storage: Storage; theme: unknown }
}

function boot(state: Record<string, string>) {
  const el = document.createElement("script")
  el.type = "application/json"
  el.id = BOOT_ELEMENT_ID
  el.textContent = JSON.stringify({ state, theme: { mode: "dark", tokens: { primary: "red" } } })
  document.head.append(el)
  new Function(ARTIFACT_SHIM)()
  return (window as unknown as ShimWindow).tappka.storage
}

describe("artifact shim", () => {
  let posted: unknown[]

  beforeEach(() => {
    posted = []
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} })
    vi.spyOn(window.parent, "postMessage").mockImplementation((message: unknown) => {
      posted.push(message)
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    document.head.innerHTML = ""
  })

  it("does not contain anything that would end its <script>", () => {
    expect(ARTIFACT_SHIM).not.toMatch(/<\/script/i)
  })

  it("replaces localStorage with the saved answers and removes the boot data", () => {
    boot({ "kviz:q1": "b" })
    expect(window.localStorage.getItem("kviz:q1")).toBe("b")
    expect(window.localStorage.getItem("missing")).toBeNull()
    expect(window.localStorage.length).toBe(1)
    expect(window.localStorage.key(0)).toBe("kviz:q1")
    expect(document.getElementById(BOOT_ELEMENT_ID)).toBeNull()
  })

  it("posts one snapshot per burst of changes", async () => {
    const store = boot({})
    store.setItem("a", "1")
    store.setItem("b", "2")
    store.removeItem("a")
    await Promise.resolve()
    const storage = posted.filter((m) => (m as { type: string }).type === ARTIFACT_MESSAGE.storage)
    expect(storage).toEqual([{ type: ARTIFACT_MESSAGE.storage, data: { b: "2" } }])
  })

  it("throws QuotaExceededError over the limit and keeps the previous value", () => {
    const store = boot({ a: "old" })
    expect(() => store.setItem("a", "x".repeat(PREPARATION_STATE_LIMITS.maxBytes))).toThrow(/limit/)
    expect(store.getItem("a")).toBe("old")
  })

  it("announces itself and applies the theme", () => {
    boot({})
    expect(posted).toContainEqual({ type: ARTIFACT_MESSAGE.ready, protocol: 1 })
    expect(document.documentElement.style.getPropertyValue("--tappka-primary")).toBe("red")
    expect(document.documentElement.getAttribute("data-tappka-mode")).toBe("dark")
  })
})

describe("artifact shim: who is looking", () => {
  afterEach(() => {
    vi.restoreAllMocks()
    document.head.innerHTML = ""
  })

  it("exposes viewer, people and perspective, follows Tappka's switcher and asks for it", () => {
    const posted: unknown[] = []
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} })
    vi.spyOn(window.parent, "postMessage").mockImplementation((message: unknown) => {
      posted.push(message)
    })
    const el = document.createElement("script")
    el.type = "application/json"
    el.id = BOOT_ELEMENT_ID
    el.textContent = JSON.stringify({
      state: {},
      theme: null,
      viewer: { key: "ondrej", firstName: "Ondřej", role: "facilitace" },
      people: [{ key: "ondrej", firstName: "Ondřej", role: "facilitace" }, { key: "adam", firstName: "Adam", role: "cross" }],
      perspective: "ondrej",
    })
    document.head.append(el)
    new Function(ARTIFACT_SHIM)()

    const tappka = (window as unknown as { tappka: { viewer: { key: string }; people: unknown[]; perspective: string; personalize: () => void } }).tappka
    expect(tappka.viewer.key).toBe("ondrej")
    expect(tappka.people).toHaveLength(2)
    expect(tappka.perspective).toBe("ondrej")

    tappka.personalize()
    expect(posted).toContainEqual({ type: ARTIFACT_MESSAGE.personalized })

    const seen: string[] = []
    window.addEventListener("tappka:perspective", (event) => seen.push((event as CustomEvent<string>).detail))
    window.dispatchEvent(new MessageEvent("message", { data: { type: ARTIFACT_MESSAGE.perspective, key: "adam" }, source: window.parent }))
    expect(tappka.perspective).toBe("adam")
    // Earlier tests' shims share this jsdom window and also listen, so the event may repeat.
    expect(seen.length).toBeGreaterThan(0)
    expect(new Set(seen)).toEqual(new Set(["adam"]))
    vi.unstubAllGlobals()
  })
})
