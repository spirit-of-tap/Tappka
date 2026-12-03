"use client"

import {
  ChevronDown,
  ClipboardPaste,
  Copy,
  History,
  ListChecks,
  Monitor,
  Smartphone,
  Trash2,
  TriangleAlert,
  Upload,
  Users,
} from "lucide-react"
import { useEffect, useEffectEvent, useRef, useState, type DragEvent, type ReactNode } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { buildAiPrompt, type PromptParticipants } from "@/lib/training-sessions/interactive/ai-prompt"
import type { NamedPreparationPerson } from "@/lib/training-sessions/interactive/people"
import type { PreparationStateData } from "@/lib/training-sessions/interactive/state"
import {
  checkInteractiveHtml,
  CLAUDE_LINK_MESSAGE,
  INTERACTIVE_HTML_MAX_BYTES,
  INTERACTIVE_HTML_TOO_LARGE_MESSAGE,
  interactiveHtmlBytes,
} from "@/lib/training-sessions/preparation-input"
import { copyTextToClipboard } from "@/lib/utils/clipboard"
import { cn } from "@/lib/utils"

import { ChecklistIllustration } from "./checklist-illustration"
import { InteractivePreparationView, type PreviewDevice } from "./interactive-preparation-view"

const KB = 1000
const HTML_FILE_ACCEPT = ".html,.htm,text/html"
const PASTED_SOURCE = "Vloženo ze schránky"

interface InteractivePreparationEditorProps {
  sessionId: string
  topic: string
  /** Who comes to the TS, written into the AI prompt. */
  participants: PromptParticipants
  /** The page's HTML; never shown as code — only uploaded, pasted, replaced or removed. */
  html: string
  onHtmlChange: (html: string) => void
  initialState: PreparationStateData
  /** A Claude link was pasted or uploaded instead of a page. */
  onClaudeLink: () => void
  /** The facilitator, so the page shows their version and can switch to others'. */
  viewer: NamedPreparationPerson | null
  /** The kind menu, shown at the start of the toolbar. */
  leading?: ReactNode
  /** The Uložit button, shown at the end of the toolbar. */
  saveButton: ReactNode
}

/** Typing into a field must keep its own paste; only page-level Ctrl+V loads a page. */
function isEditableTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)
  )
}

function Benefit({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <span className="mt-0.5 text-primary">{icon}</span>
      <span>{children}</span>
    </li>
  )
}

export function InteractivePreparationEditor({
  sessionId,
  topic,
  participants,
  html,
  onHtmlChange,
  initialState,
  onClaudeLink,
  viewer,
  leading,
  saveButton,
}: InteractivePreparationEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  // Where the current page came from, for the page menu; null for the saved page.
  const [source, setSource] = useState<string | null>(null)
  const [device, setDevice] = useState<PreviewDevice>("desktop")
  const [overflow, setOverflow] = useState(false)
  const hasPage = html.trim() !== ""

  function accept(content: string, from: string): void {
    const problem = checkInteractiveHtml(content)
    if (problem === CLAUDE_LINK_MESSAGE) {
      onClaudeLink()
      return
    }
    if (problem) {
      toast.error(problem)
      return
    }
    onHtmlChange(content.trim())
    setSource(from)
    setOverflow(false)
    toast.success("Stránka je nahraná. Zkontroluj ji a ulož přípravu.")
  }

  async function acceptFile(file: File | undefined): Promise<void> {
    if (!file) return
    if (file.size > INTERACTIVE_HTML_MAX_BYTES) {
      toast.error(INTERACTIVE_HTML_TOO_LARGE_MESSAGE)
      return
    }
    accept(await file.text(), file.name)
  }

  async function pasteFromClipboard(): Promise<void> {
    try {
      accept(await navigator.clipboard.readText(), PASTED_SOURCE)
    } catch {
      toast.info("Prohlížeč nedovolil číst schránku. Vlož kód klávesami Ctrl+V (na Macu ⌘V).")
    }
  }

  // Ctrl+V anywhere on the page (outside text fields) loads the copied page code.
  const onPaste = useEffectEvent((event: ClipboardEvent) => {
    if (isEditableTarget(event.target)) return
    const text = event.clipboardData?.getData("text/plain") ?? ""
    if (text.trim() === "") return
    event.preventDefault()
    accept(text, PASTED_SOURCE)
  })

  useEffect(() => {
    const listener = (event: ClipboardEvent) => onPaste(event)
    document.addEventListener("paste", listener)
    return () => document.removeEventListener("paste", listener)
  }, [])

  async function copyPrompt() {
    try {
      await copyTextToClipboard(buildAiPrompt({ topic, participants }))
      toast.success("Prompt zkopírovaný. Vlož ho své AI.")
    } catch {
      toast.error("Prompt se nepodařilo zkopírovat")
    }
  }

  // Dropping a file anywhere on the editor uploads (or replaces) the page.
  const dropHandlers = {
    onDragOver: (event: DragEvent) => {
      if (!event.dataTransfer.types.includes("Files")) return
      event.preventDefault()
      setDragging(true)
    },
    onDragLeave: (event: DragEvent) => {
      if (event.currentTarget.contains(event.relatedTarget as Node | null)) return
      setDragging(false)
    },
    onDrop: (event: DragEvent) => {
      event.preventDefault()
      setDragging(false)
      void acceptFile(event.dataTransfer.files[0])
    },
  }

  const fileInput = (
    <input
      ref={fileInputRef}
      type="file"
      accept={HTML_FILE_ACCEPT}
      className="sr-only"
      tabIndex={-1}
      aria-hidden
      onChange={(event) => {
        void acceptFile(event.target.files?.[0])
        event.target.value = ""
      }}
    />
  )

  if (!hasPage) {
    return (
      <div
        {...dropHandlers}
        className={cn(
          "rounded-xl border-2 border-dashed p-5 transition-colors sm:p-6",
          dragging ? "border-primary bg-primary/5" : "border-border bg-card",
        )}
      >
        {fileInput}
        {leading && <div className="mb-3">{leading}</div>}
        <div className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
          <div className="space-y-5">
            <div className="space-y-2">
              <h3 className="font-heading text-xl font-bold tracking-tight">
                Vlastní stránka, která si pamatuje, co kdo vyplnil
              </h3>
              <p className="max-w-prose text-sm text-muted-foreground">
                Interaktivní přípravu ti na míru vytvoří tvoje AI: úkoly, kvíz, kartičky, vlastní formátování.
              </p>
            </div>
            <ul className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
              <Benefit icon={<ListChecks className="size-4" aria-hidden />}>Úkoly si každý odškrtává sám</Benefit>
              <Benefit icon={<Smartphone className="size-4" aria-hidden />}>Pamatuje si to i na mobilu</Benefit>
              <Benefit icon={<Users className="size-4" aria-hidden />}>Může být na míru každému</Benefit>
              <Benefit icon={<History className="size-4" aria-hidden />}>Zůstane v historii TS</Benefit>
            </ul>
            <ol className="space-y-3 border-t pt-5 text-sm">
              <li className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="font-heading font-bold text-primary">1</span>
                <span className="min-w-0 flex-1">Zkopíruj prompt. Téma, tým i crossy už v něm jsou.</span>
                <Button variant="outline" size="sm" onClick={() => void copyPrompt()}>
                  <Copy className="size-4" aria-hidden />
                  Zkopírovat prompt
                </Button>
              </li>
              <li className="flex items-center gap-3">
                <span className="font-heading font-bold text-primary">2</span>
                <span>Pošli ho své AI a doplň, co má příprava obsahovat.</span>
              </li>
              <li className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="font-heading font-bold text-primary">3</span>
                <span className="min-w-0 flex-1">Přetáhni sem soubor .html, nebo vlož zkopírovaný kód.</span>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => fileInputRef.current?.click()}>
                    <Upload className="size-4" aria-hidden />
                    Vybrat soubor
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => void pasteFromClipboard()}>
                    <ClipboardPaste className="size-4" aria-hidden />
                    Vložit zkopírovaný kód
                  </Button>
                </div>
              </li>
            </ol>
          </div>
          <ChecklistIllustration className="mx-auto hidden md:block" />
        </div>
      </div>
    )
  }

  const pageMenu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm">
          Stránka
          <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel className="font-normal">
          <span className="block text-sm font-medium">
            {source ?? "Nahraná stránka"}, {Math.ceil(interactiveHtmlBytes(html) / KB)} KB
          </span>
          <span className="block text-xs text-muted-foreground">
            Chceš něco změnit? Napiš to své AI a nahraj novou verzi. Vyplněné odpovědi lidem zůstanou.
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => fileInputRef.current?.click()}>
          <Upload className="size-4" aria-hidden />
          Nahrát novou verzi
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void pasteFromClipboard()}>
          <ClipboardPaste className="size-4" aria-hidden />
          Vložit zkopírovaný kód
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void copyPrompt()}>
          <Copy className="size-4" aria-hidden />
          Zkopírovat prompt pro AI
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => {
            onHtmlChange("")
            setSource(null)
          }}
        >
          <Trash2 className="size-4" aria-hidden />
          Odebrat stránku
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )

  const deviceToggle = (
    <ToggleGroup
      type="single"
      size="sm"
      value={device}
      onValueChange={(value) => value && setDevice(value as PreviewDevice)}
      aria-label="Zobrazit jako"
    >
      <ToggleGroupItem value="desktop" aria-label="Počítač" title="Počítač">
        <Monitor className="size-4" aria-hidden />
      </ToggleGroupItem>
      <ToggleGroupItem value="mobile" aria-label="Mobil" title="Mobil">
        <Smartphone className="size-4" aria-hidden />
      </ToggleGroupItem>
    </ToggleGroup>
  )

  return (
    <div {...dropHandlers} className="relative space-y-2">
      {fileInput}
      {overflow && device === "mobile" && (
        <p role="status" className="flex items-center gap-2 rounded-md bg-warning/10 p-2 text-xs text-warning-strong">
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          Stránka se na mobil nevejde a jde posouvat do strany. Požádej AI, ať ji upraví.
        </p>
      )}
      <InteractivePreparationView
        sessionId={sessionId}
        html={html}
        initialState={initialState}
        viewer={viewer}
        people={participants.people}
        device={device}
        onOverflowChange={setOverflow}
        leading={leading}
        actions={
          <>
            {deviceToggle}
            {pageMenu}
            {saveButton}
          </>
        }
      />
      {dragging && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl border-2 border-dashed border-primary bg-background/85">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Upload className="size-4 text-primary" aria-hidden />
            Pusť soubor a nahradí stránku
          </p>
        </div>
      )}
    </div>
  )
}
