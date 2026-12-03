// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest"

import { CHECKLIST_ITEMS_PLACEHOLDER, CHECKLIST_SNIPPET, CHECKLIST_STORAGE_KEY } from "./checklist-snippet"

const ITEMS = `var CHECKLIST = [
    { id: "precti", text: "Přečti kapitolu", detail: "20 minut", link: "https://example.com/k" },
    { id: "otazka", text: "Připrav otázku" },
    { id: "video", text: "Pusť si video" }
  ];`

/** Mounts the snippet with given tasks and runs its script, as the browser would on page load. */
function mount(items: string = ITEMS) {
  document.body.innerHTML = CHECKLIST_SNIPPET.replace(CHECKLIST_ITEMS_PLACEHOLDER, items)
  const script = document.body.querySelector("script")?.textContent ?? ""
  new Function(script)()
  return {
    boxes: () => Array.from(document.querySelectorAll<HTMLInputElement>(".tappka-checklist input[type=checkbox]")),
    count: () => document.querySelector(".tappka-checklist__count")?.textContent,
    doneNote: () => document.querySelector<HTMLElement>(".tappka-checklist__done"),
  }
}

describe("checklist snippet", () => {
  afterEach(() => {
    localStorage.clear()
    document.body.innerHTML = ""
  })

  it("contains the placeholder the AI replaces", () => {
    expect(CHECKLIST_SNIPPET).toContain(CHECKLIST_ITEMS_PLACEHOLDER)
  })

  it("renders every task with its detail and link", () => {
    const view = mount()
    expect(view.boxes()).toHaveLength(3)
    expect(view.count()).toBe("0 z 3")
    expect(document.body.textContent).toContain("20 minut")
    expect(document.querySelector<HTMLAnchorElement>(".tappka-checklist__link")?.href).toBe("https://example.com/k")
  })

  it("saves ticked task ids and restores them on the next load", () => {
    const view = mount()
    view.boxes()[1].click()
    expect(JSON.parse(localStorage.getItem(CHECKLIST_STORAGE_KEY) ?? "[]")).toEqual(["otazka"])
    expect(view.count()).toBe("1 z 3")

    const reloaded = mount()
    expect(reloaded.boxes().map((box) => box.checked)).toEqual([false, true, false])
  })

  it("keeps progress when tasks are reworded or reordered, and drops removed ones", () => {
    localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(["otazka", "smazany-ukol"]))
    const view = mount(`var CHECKLIST = [
    { id: "otazka", text: "Připrav si dvě otázky" },
    { id: "precti", text: "Přečti kapitolu" }
  ];`)
    expect(view.boxes().map((box) => box.checked)).toEqual([true, false])
    expect(view.count()).toBe("1 z 2")
  })

  it("celebrates once everything is done", () => {
    const view = mount()
    // Each tick re-renders the list, so look the boxes up again every time.
    for (let i = 0; i < 3; i += 1) view.boxes()[i].click()
    expect(view.doneNote()?.hidden).toBe(false)
  })

  it("survives corrupted saved data", () => {
    localStorage.setItem(CHECKLIST_STORAGE_KEY, "{not json")
    expect(mount().count()).toBe("0 z 3")
  })
})

interface TappkaGlobal {
  tappka?: {
    viewer: { key: string; firstName: string }
    people: Array<{ key: string; firstName: string }>
    perspective: string
    personalize: () => void
  }
}

describe("checklist snippet personalisation", () => {
  const PERSONAL = `var CHECKLIST = [
    { id: "vsichni", text: "Pro všechny" },
    { id: "jen-ondra", text: "Jen pro Ondřeje", for: ["ondrej"] },
    { id: "jen-adam", text: "Jen pro Adama", for: ["adam"] }
  ];`
  let personalized = 0

  function setViewer(perspective: string) {
    ;(window as unknown as TappkaGlobal).tappka = {
      viewer: { key: "ondrej", firstName: "Ondřej" },
      people: [
        { key: "ondrej", firstName: "Ondřej" },
        { key: "adam", firstName: "Adam" },
      ],
      perspective,
      personalize: () => {
        personalized += 1
      },
    }
  }

  afterEach(() => {
    delete (window as unknown as TappkaGlobal).tappka
    localStorage.clear()
    document.body.innerHTML = ""
    personalized = 0
  })

  it("shows the viewer their own tasks, tags personal ones and asks Tappka for the switcher", () => {
    setViewer("ondrej")
    const view = mount(PERSONAL)
    const list = document.querySelector(".tappka-checklist__list")?.textContent ?? ""
    expect(list).toContain("Jen pro Ondřeje")
    expect(list).not.toContain("Jen pro Adama")
    expect(list).toContain("jen pro tebe")
    expect(view.count()).toBe("0 z 2")
    expect(personalized).toBe(1)
  })

  it("shows someone else's version read-only and re-renders on a perspective switch", () => {
    setViewer("ondrej")
    const view = mount(PERSONAL)
    view.boxes()[0].click()

    const tappka = (window as unknown as TappkaGlobal).tappka
    if (!tappka) throw new Error("no tappka")
    tappka.perspective = "adam"
    window.dispatchEvent(new Event("tappka:perspective"))

    expect(document.querySelector(".tappka-checklist__list")?.textContent).toContain("Jen pro Adama")
    expect(view.boxes().every((box) => box.disabled && !box.checked)).toBe(true)
    expect(document.querySelector(".tappka-checklist__readonly")?.textContent).toContain("Prohlížíš úkoly pro: Adam")
    expect(JSON.parse(localStorage.getItem(CHECKLIST_STORAGE_KEY) ?? "[]")).toEqual(["vsichni"])
  })

  it("shows every task when opened outside Tappka", () => {
    const view = mount(PERSONAL)
    expect(view.boxes()).toHaveLength(3)
  })
})
