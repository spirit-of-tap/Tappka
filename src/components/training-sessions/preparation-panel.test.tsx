import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { buildDraftKey, writeDraft } from "@/lib/editor-drafts/draft-storage"
import { PreparationPanel } from "./preparation-panel"

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }))
vi.mock("@/components/essays/tiptap-editor", () => ({
  TiptapEditor: ({ onChange }: { onChange?: (json: object) => void }) => (
    <div data-testid="tiptap-editor">
      <textarea
        aria-label="Editor přípravy"
        onChange={(e) =>
          onChange?.({
            type: "doc",
            content: [{ type: "paragraph", content: [{ type: "text", text: e.target.value }] }],
          })
        }
      />
    </div>
  ),
}))

const LINK_ONLY_DOC = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [
        {
          type: "text",
          text: "https://docs.google.com/document/d/1ogZoqTFVRuPUCs38oyaJcp8yT1Std-Rv0fC40YRJw1o/edit?usp=sharing",
          marks: [{ type: "link", attrs: { href: "https://docs.google.com/document/d/abc/edit" } }],
        },
      ],
    },
  ],
}

const RICH_DOC = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [
        {
          type: "text",
          text: "Cíl: rozebrat 3 knihy na pomoc při výběru k četbě. Přečtěte si prosím první dvě kapitoly a připravte si dvě otázky do diskuze. Sejdeme se v kruhu a každá skupina představí hlavní myšlenku.",
        },
      ],
    },
    {
      type: "paragraph",
      content: [{ type: "text", text: "Podklady v prezentaci." }],
    },
  ],
}

function renderPanel(contentJson: object | null) {
  return render(
    <PreparationPanel
      sessionId="session-1"
      topic="Knihy 3v1"
      canEdit
      upcoming
      contentJson={contentJson}
      publishedAt={null}
      attachments={[]}
      startsAt="2026-11-16T07:00:00.000Z"
      endsAt="2026-11-16T11:00:00.000Z"
      facilitatorNames={[]}
    />,
  )
}

describe("PreparationPanel link-only warning", () => {
  it("nudges inline and warns instead of saving when the preparation is only a link", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) })
    vi.stubGlobal("fetch", fetchMock)
    renderPanel(LINK_ONLY_DOC)

    const note = screen.getByRole("note")
    expect(note).toHaveTextContent("Zatím je tu jen odkaz")
    expect(within(note).getByRole("link", { name: /Otevři dokument/ })).toHaveAttribute(
      "href",
      "https://docs.google.com/document/d/abc/edit",
    )

    fireEvent.click(screen.getByRole("button", { name: "Uložit" }))

    expect(await screen.findByText("Vložit přípravu rovnou do Tappky?")).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })

  it("saves after confirming a link-only preparation", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) })
    vi.stubGlobal("fetch", fetchMock)
    renderPanel(LINK_ONLY_DOC)

    fireEvent.click(screen.getByRole("button", { name: "Uložit" }))
    fireEvent.click(await screen.findByRole("button", { name: "Uložit jen odkaz" }))

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/training-sessions/session-1/preparation",
      expect.objectContaining({ method: "PUT" }),
    )
    vi.unstubAllGlobals()
  })

  it("keeps editing when the desired action is chosen", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) })
    vi.stubGlobal("fetch", fetchMock)
    renderPanel(LINK_ONLY_DOC)

    fireEvent.click(screen.getByRole("button", { name: "Uložit" }))
    fireEvent.click(await screen.findByRole("button", { name: "Doplním text sem" }))

    await waitFor(() =>
      expect(screen.queryByText("Vložit přípravu rovnou do Tappky?")).not.toBeInTheDocument(),
    )
    expect(fetchMock).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })

  it("saves rich preparation text without a warning", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) })
    vi.stubGlobal("fetch", fetchMock)
    renderPanel(RICH_DOC)

    expect(screen.queryByRole("note")).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Uložit" }))

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(screen.queryByText("Vložit přípravu rovnou do Tappky?")).not.toBeInTheDocument()
    vi.unstubAllGlobals()
  })
})

describe("PreparationPanel save shortcut", () => {
  it("saves rich text on Ctrl+S", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) })
    vi.stubGlobal("fetch", fetchMock)
    renderPanel(RICH_DOC)

    fireEvent.keyDown(window, { key: "s", ctrlKey: true })

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/training-sessions/session-1/preparation",
      expect.objectContaining({ method: "PUT" }),
    )
    expect(screen.queryByText("Vložit přípravu rovnou do Tappky?")).not.toBeInTheDocument()
    vi.unstubAllGlobals()
  })

  it("saves rich text on Cmd+S", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) })
    vi.stubGlobal("fetch", fetchMock)
    renderPanel(RICH_DOC)

    fireEvent.keyDown(window, { key: "s", metaKey: true })

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    vi.unstubAllGlobals()
  })

  it("warns instead of saving on Ctrl+S when the preparation is only a link", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) })
    vi.stubGlobal("fetch", fetchMock)
    renderPanel(LINK_ONLY_DOC)

    fireEvent.keyDown(window, { key: "s", ctrlKey: true })

    expect(await screen.findByText("Vložit přípravu rovnou do Tappky?")).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })

  it("ignores a repeat Ctrl+S while a save is in flight", async () => {
    let resolveSave!: (value: unknown) => void
    const fetchMock = vi.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSave = resolve
        }),
    )
    vi.stubGlobal("fetch", fetchMock)
    renderPanel(RICH_DOC)

    fireEvent.keyDown(window, { key: "s", ctrlKey: true })
    fireEvent.keyDown(window, { key: "s", ctrlKey: true })
    resolveSave({ ok: true, json: async () => ({}) })

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    vi.unstubAllGlobals()
  })
})

describe("PreparationPanel draft recovery", () => {
  const scope = "preparation:session-1"

  beforeEach(() => {
    window.localStorage.clear()
  })

  it("offers to restore a draft and saves the restored content", async () => {
    writeDraft(window.localStorage, scope, { contentJson: RICH_DOC })
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) })
    vi.stubGlobal("fetch", fetchMock)
    renderPanel(null)

    expect(screen.getByText(/Máš rozepsaný text z/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Obnovit" }))
    expect(screen.queryByText(/Máš rozepsaný text z/)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Uložit" }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/training-sessions/session-1/preparation",
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify({ contentJson: RICH_DOC, kind: "rich", interactiveHtml: null }),
        }),
      )
    })

    // The saved content is on the server and the editor still holds exactly
    // that content, so the local draft is redundant.
    expect(window.localStorage.getItem(buildDraftKey(scope))).toBeNull()
  })

  it("keeps the draft when the person keeps typing during the save", async () => {
    writeDraft(window.localStorage, scope, { contentJson: RICH_DOC })
    let resolveFetch: (value: unknown) => void
    const fetchMock = vi.fn(() => new Promise((resolve) => { resolveFetch = resolve }))
    vi.stubGlobal("fetch", fetchMock)
    renderPanel(null)

    fireEvent.click(screen.getByRole("button", { name: "Obnovit" }))

    fireEvent.click(screen.getByRole("button", { name: "Uložit" }))
    // While the PUT is in flight, the person keeps typing.
    fireEvent.change(screen.getByLabelText("Editor přípravy"), { target: { value: "ještě píšu" } })
    resolveFetch!({ ok: true, json: async () => ({}) })
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))

    expect(window.localStorage.getItem(buildDraftKey(scope))).not.toBeNull()
  })

  it("Zahodit clears the draft and hides the banner", async () => {
    writeDraft(window.localStorage, scope, { contentJson: RICH_DOC })
    vi.stubGlobal("fetch", vi.fn())
    renderPanel(null)

    fireEvent.click(screen.getByRole("button", { name: "Zahodit" }))

    expect(screen.queryByText(/Máš rozepsaný text z/)).not.toBeInTheDocument()
    expect(window.localStorage.getItem(buildDraftKey(scope))).toBeNull()
  })

  it("stays silent when the published copy is newer than the draft", () => {
    // Both timestamps must stay inside the 14-day TTL, or the draft would be
    // dropped by expiry before the comparison ever runs.
    const now = Date.now()
    window.localStorage.setItem(buildDraftKey(scope), JSON.stringify({
      savedAt: new Date(now - 2 * 3_600_000).toISOString(),
      payload: { contentJson: RICH_DOC },
    }))
    render(
      <PreparationPanel
        sessionId="session-1"
        topic="Knihy 3v1"
        canEdit
        upcoming
        contentJson={RICH_DOC}
        publishedAt={new Date(now - 3_600_000).toISOString()}
        attachments={[]}
        startsAt="2026-11-16T07:00:00.000Z"
        endsAt="2026-11-16T11:00:00.000Z"
        facilitatorNames={[]}
      />,
    )

    expect(screen.queryByText(/Máš rozepsaný text z/)).not.toBeInTheDocument()
  })

  it("viewers never see the recovery banner", () => {
    writeDraft(window.localStorage, scope, { contentJson: RICH_DOC })
    render(
      <PreparationPanel
        sessionId="session-1"
        topic="Knihy 3v1"
        canEdit={false}
        upcoming
        contentJson={RICH_DOC}
        publishedAt="2026-11-16T07:00:00.000Z"
        attachments={[]}
        startsAt="2026-11-16T07:00:00.000Z"
        endsAt="2026-11-16T11:00:00.000Z"
        facilitatorNames={[]}
      />,
    )

    expect(screen.queryByText(/Máš rozepsaný text z/)).not.toBeInTheDocument()
  })

  it("withdraws the recovery offer once the person starts editing", () => {
    writeDraft(window.localStorage, scope, { contentJson: RICH_DOC })
    vi.stubGlobal("fetch", vi.fn())
    renderPanel(null)

    expect(screen.getByText(/Máš rozepsaný text z/)).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText("Editor přípravy"), { target: { value: "nový text" } })

    expect(screen.queryByText(/Máš rozepsaný text z/)).not.toBeInTheDocument()
  })

  it("survives a tampered draft payload", () => {
    window.localStorage.setItem(buildDraftKey(scope), JSON.stringify({
      savedAt: new Date().toISOString(),
      payload: null,
    }))
    vi.stubGlobal("fetch", vi.fn())
    renderPanel(null)

    expect(screen.getByText(/Máš rozepsaný text z/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Obnovit" }))

    expect(screen.queryByText(/Máš rozepsaný text z/)).not.toBeInTheDocument()
  })
})

const CLAUDE_DOC = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Příprava", marks: [{ type: "link", attrs: { href: "https://claude.ai/public/artifacts/abc" } }] },
      ],
    },
  ],
}

const PAGE_HTML = "<!doctype html><html><body><h1>Kvíz</h1></body></html>"

describe("PreparationPanel Claude links", () => {
  it("explains a Claude artifact link in a friendly dialog and never offers „Uložit jen odkaz“", async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)
    renderPanel(CLAUDE_DOC)

    expect(await screen.findByText("Ať příprava v Tappce zůstane")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Vytvořit interaktivní přípravu" })).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Zpět k textu" }))
    await waitFor(() => expect(screen.queryByText("Ať příprava v Tappce zůstane")).not.toBeInTheDocument())

    expect(screen.getByRole("alert")).toHaveTextContent("Artefakt z Clauda časem zmizí")
    fireEvent.click(screen.getByRole("button", { name: "Uložit" }))
    expect(await screen.findByText("Ať příprava v Tappce zůstane")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Uložit jen odkaz" })).not.toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })

  it("switches straight to the interactive page from the dialog", async () => {
    renderPanel(CLAUDE_DOC)
    fireEvent.click(await screen.findByRole("button", { name: "Vytvořit interaktivní přípravu" }))

    expect(await screen.findByText("Vlastní stránka, která si pamatuje, co kdo vyplnil")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Druh přípravy: Interaktivní stránka" })).toBeInTheDocument()
  })
})

function pastePage(html: string) {
  const event = new Event("paste", { bubbles: true, cancelable: true }) as Event & { clipboardData: unknown }
  event.clipboardData = { getData: () => html }
  fireEvent(document.body, event)
}

describe("PreparationPanel interactive kind", () => {
  it("explains what an interactive page is and offers the prompt and upload in one place", () => {
    renderPanel(null)
    fireEvent.click(screen.getByRole("radio", { name: /Interaktivní stránka/ }))

    expect(screen.getByText("Vlastní stránka, která si pamatuje, co kdo vyplnil")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Zkopírovat prompt/ })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Vybrat soubor/ })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Vložit zkopírovaný kód/ })).toBeInTheDocument()
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument()
    // Nothing to save until there is a page.
    expect(screen.queryByRole("button", { name: "Uložit" })).not.toBeInTheDocument()
  })

  it("turns into the page itself with one toolbar once a page is pasted, and saves it", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) })
    vi.stubGlobal("fetch", fetchMock)
    renderPanel(null)
    fireEvent.click(screen.getByRole("radio", { name: /Interaktivní stránka/ }))
    pastePage(PAGE_HTML)

    const frame = await screen.findByTitle("Interaktivní příprava")
    expect(frame.getAttribute("srcdoc")).toContain("<h1>Kvíz</h1>")
    expect(screen.queryByText(/<!doctype html>/)).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Stránka/ })).toBeInTheDocument()
    expect(screen.getByRole("radio", { name: "Mobil" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Druh přípravy: Interaktivní stránka" })).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Uložit" }))
    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    const saveCall = fetchMock.mock.calls.find(([url]) => url === "/api/training-sessions/session-1/preparation")
    expect(JSON.parse(saveCall?.[1].body as string)).toMatchObject({ kind: "interactive", interactiveHtml: PAGE_HTML })
    vi.unstubAllGlobals()
  })

  it("explains instead of loading when a Claude link is pasted in place of a page", async () => {
    renderPanel(null)
    fireEvent.click(screen.getByRole("radio", { name: /Interaktivní stránka/ }))
    pastePage("https://claude.ai/public/artifacts/abc")

    expect(await screen.findByText("Ať příprava v Tappce zůstane")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Rozumím, nahraju stránku" })).toBeInTheDocument()
    expect(screen.queryByTitle("Interaktivní příprava")).not.toBeInTheDocument()
  })

  it("refuses Ctrl+S on an interactive preparation without a page", async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)
    const { toast } = await import("sonner")
    renderPanel(null)
    fireEvent.click(screen.getByRole("radio", { name: /Interaktivní stránka/ }))
    fireEvent.keyDown(window, { key: "s", ctrlKey: true })

    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("Nahraj soubor se stránkou"))
    expect(fetchMock).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })

  it("warns before switching a written preparation to interactive", () => {
    renderPanel(null)
    fireEvent.change(screen.getByLabelText("Editor přípravy"), { target: { value: "Rozepsaný text přípravy" } })
    fireEvent.click(screen.getByRole("radio", { name: /Interaktivní stránka/ }))
    expect(screen.getByText("Přepnout na interaktivní?")).toBeInTheDocument()
  })

  it("shows viewers just the page with its slim bar", () => {
    render(
      <PreparationPanel
        sessionId="session-1"
        topic="Knihy 3v1"
        canEdit={false}
        upcoming
        contentJson={{ type: "doc", content: [{ type: "paragraph" }] }}
        publishedAt="2026-11-10T10:00:00.000Z"
        kind="interactive"
        interactiveHtml={PAGE_HTML}
        preparationState={{ "kviz:q1": "b" }}
        attachments={[]}
        startsAt="2026-11-16T07:00:00.000Z"
        endsAt="2026-11-16T11:00:00.000Z"
        facilitatorNames={[]}
      />,
    )
    expect(screen.getByText("Odpovědi se ukládají a vidíš je jen ty")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Začít znovu" })).toBeInTheDocument()
    expect(screen.queryByText("Facilitace na přípravě pracuje")).not.toBeInTheDocument()
    const frame = screen.getByTitle("Interaktivní příprava")
    expect(frame.getAttribute("srcdoc")).toContain("<h1>Kvíz</h1>")
    expect(frame.getAttribute("srcdoc")).toContain("kviz:q1")
  })
})

describe("PreparationPanel view as others", () => {
  it("lets a facilitator see the saved text preparation as viewers do, and go back to editing", () => {
    render(
      <PreparationPanel
        sessionId="session-1"
        topic="Knihy 3v1"
        canEdit
        upcoming
        contentJson={RICH_DOC}
        publishedAt="2026-11-10T10:00:00.000Z"
        attachments={[]}
        startsAt="2026-11-16T07:00:00.000Z"
        endsAt="2026-11-16T11:00:00.000Z"
        facilitatorNames={[]}
      />,
    )
    fireEvent.click(screen.getByRole("button", { name: /Jak to vidí ostatní/ }))

    expect(screen.getByText("Takhle uloženou přípravu vidí ostatní.")).toBeInTheDocument()
    expect(screen.queryByLabelText("Editor přípravy")).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: /Upravit/ }))
    expect(screen.getByLabelText("Editor přípravy")).toBeInTheDocument()
  })
})
