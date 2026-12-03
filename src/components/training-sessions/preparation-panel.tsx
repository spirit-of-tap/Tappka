"use client"

import { Eye, FileText, Link2Off, Megaphone, Pencil, ShieldAlert } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { DraftRecoveryBanner } from "@/components/editor-drafts/draft-recovery-banner"
import { TiptapEditor } from "@/components/essays/tiptap-editor"
import { TiptapRenderer } from "@/components/essays/tiptap-renderer"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/responsive-alert-dialog"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { isDraftNewerThan } from "@/lib/editor-drafts/draft-storage"
import { useEditorDraft } from "@/lib/editor-drafts/use-editor-draft"
import { contentTextFromJson, EMPTY_DOC, normalizeContentJson } from "@/lib/essays/content-text"
import { countWords } from "@/lib/essays/text-stats"
import type { PromptParticipants } from "@/lib/training-sessions/interactive/ai-prompt"
import type { NamedPreparationPerson } from "@/lib/training-sessions/interactive/people"
import type { PreparationStateData } from "@/lib/training-sessions/interactive/state"
import {
  checkPreparationInput,
  CLAUDE_LINK_MESSAGE,
  PREPARATION_KINDS,
  type PreparationKind,
} from "@/lib/training-sessions/preparation-input"
import { findBlockedClaudeLink, findPreparationLink, isLinkOnlyPreparation } from "@/lib/training-sessions/preparation-links"
import type { TsAttachmentSummary } from "@/lib/training-sessions/types"

import { CopyPreparationButton } from "./copy-preparation-button"
import { CopyTeamsMessageButton } from "./copy-teams-message-button"
import { ClaudeLinkDialog } from "./interactive/claude-link-dialog"
import { InteractivePreparationEditor } from "./interactive/interactive-preparation-editor"
import { InteractivePreparationView } from "./interactive/interactive-preparation-view"
import { PreparationKindMenu, PreparationKindPicker } from "./interactive/preparation-kind-picker"
import { LinkOnlyPreparationSteps } from "./link-only-preparation-steps"
import { PreparationAttachments } from "./preparation-attachments"
import { PreparationInProgress } from "./preparation-in-progress"
import { PreparationMoveIllustration } from "./preparation-move-illustration"

interface PreparationPanelProps {
  sessionId: string
  topic: string
  canEdit: boolean
  /** Off when the page already shows the copy icon next to its "Příprava" heading. */
  showCopy?: boolean
  /** Before the TS starts a missing preparation is "being written"; afterwards it is just missing. */
  upcoming: boolean
  contentJson: object | null
  publishedAt: string | null
  /** "interactive": contentJson is the summary and interactiveHtml the sandboxed page. */
  kind?: PreparationKind
  interactiveHtml?: string | null
  /** The viewer's own saved answers for the interactive page. */
  preparationState?: PreparationStateData
  /** Who comes to the TS, with page keys: the AI prompt lists them, the page tailors content to them. */
  participants?: PromptParticipants
  /** The person looking at the page, as the page sees them. */
  viewerPerson?: NamedPreparationPerson | null
  /** Supporting files shown under the text; never a substitute for it. */
  attachments: TsAttachmentSummary[]
  /** For the facilitators' Teams announcement. */
  startsAt: string
  endsAt: string
  facilitatorNames: string[]
}

const SAVE_SUCCESS_MESSAGE = "Příprava uložena"
const SAVE_ERROR_MESSAGE = "Přípravu se nepodařilo uložit"

const NO_PREPARATION_STATE: PreparationStateData = {}
const NO_PARTICIPANTS: PromptParticipants = { teamName: null, people: [] }

function isPreparationKind(value: unknown): value is PreparationKind {
  return typeof value === "string" && (PREPARATION_KINDS as readonly string[]).includes(value)
}

interface PreparationDraftPayload {
  contentJson: object
  kind?: PreparationKind
  interactiveHtml?: string
}

/**
 * Untrusted localStorage payloads must be coerced before render: a tampered
 * entry like `{ savedAt, payload: null }` passes the storage shape check but
 * would crash the banner's word count otherwise.
 */
function sanitizePreparationDraft(payload: unknown): PreparationDraftPayload {
  const p = (typeof payload === "object" && payload !== null ? payload : {}) as Record<string, unknown>
  return {
    contentJson: (p.contentJson ?? {}) as object,
    kind: isPreparationKind(p.kind) ? p.kind : undefined,
    interactiveHtml: typeof p.interactiveHtml === "string" ? p.interactiveHtml : undefined,
  }
}

interface PreparationReadOnlyProps {
  sessionId: string
  topic: string
  showCopy: boolean
  upcoming: boolean
  contentJson: object | null
  publishedAt: string | null
  savedKind: PreparationKind
  savedInteractiveHtml: string | null
  preparationState: PreparationStateData
  attachments: TsAttachmentSummary[]
  viewerPerson: NamedPreparationPerson | null
  people: NamedPreparationPerson[]
}

/** The saved preparation as everyone sees it. Facilitators get the same view via „Jak to vidí ostatní“. */
function PreparationReadOnly({
  sessionId,
  topic,
  showCopy,
  upcoming,
  contentJson,
  publishedAt,
  savedKind,
  savedInteractiveHtml,
  preparationState,
  attachments,
  viewerPerson,
  people,
}: PreparationReadOnlyProps) {
  const interactive = savedKind === "interactive" && savedInteractiveHtml ? savedInteractiveHtml : null
  const text = contentJson !== null && contentTextFromJson(contentJson) !== "" ? contentJson : null
  if (!publishedAt || (text === null && interactive === null)) {
    if (upcoming) {
      return (
        <Empty className="py-8">
          <EmptyHeader>
            <PreparationInProgress />
            <EmptyTitle className="mt-2">Facilitace na přípravě pracuje</EmptyTitle>
            <EmptyDescription>Jakmile bude hotová, objeví se tady.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )
    }
    return (
      <Empty className="py-8">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FileText className="size-6 text-muted-foreground" aria-hidden />
          </EmptyMedia>
          <EmptyTitle>Příprava chybí</EmptyTitle>
          <EmptyDescription>K tomuto setkání příprava nevznikla.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }
  return (
    <div className="space-y-6">
      {text !== null &&
        (showCopy ? (
          <div className="relative">
            <div className="absolute right-0 top-0">
              <CopyPreparationButton topic={topic} contentJson={text} />
            </div>
            <TiptapRenderer content={text} />
          </div>
        ) : (
          <TiptapRenderer content={text} />
        ))}
      {interactive && (
        <InteractivePreparationView
          sessionId={sessionId}
          html={interactive}
          initialState={preparationState}
          viewer={viewerPerson}
          people={people}
        />
      )}
      <PreparationAttachments sessionId={sessionId} attachments={attachments} canEdit={false} />
    </div>
  )
}

export function PreparationPanel({
  sessionId,
  topic,
  canEdit,
  showCopy = true,
  upcoming,
  contentJson,
  publishedAt,
  kind: savedKind = "rich",
  interactiveHtml: savedInteractiveHtml = null,
  preparationState = NO_PREPARATION_STATE,
  participants = NO_PARTICIPANTS,
  viewerPerson = null,
  attachments,
  startsAt,
  endsAt,
  facilitatorNames,
}: PreparationPanelProps) {
  const router = useRouter()
  const [doc, setDoc] = useState<object>(contentJson ?? EMPTY_DOC)
  const [pending, setPending] = useState(false)
  const [linkWarningOpen, setLinkWarningOpen] = useState(false)
  const [kind, setKind] = useState<PreparationKind>(savedKind)
  const [html, setHtml] = useState(savedInteractiveHtml ?? "")
  // A kind switch that would drop content on save waits here for confirmation.
  const [pendingKind, setPendingKind] = useState<PreparationKind | null>(null)
  // Facilitators otherwise only ever see the editor; this shows the saved version as viewers get it.
  const [viewAsOthers, setViewAsOthers] = useState(false)
  // The Claude-link explainer opens by itself once per pasted link, and again on save or on request.
  const [dismissedClaudeLink, setDismissedClaudeLink] = useState<string | null>(null)
  const [claudeDialogRequested, setClaudeDialogRequested] = useState(false)
  // Remounts the editor after a draft restore: TiptapEditor only applies
  // initialContent to an empty editor, so a non-empty one must be recreated
  // to visibly show the restored doc.
  const [editorKey, setEditorKey] = useState(0)

  // Save entry for the window Ctrl+S shortcut below. Null for viewers, so the
  // browser keeps its own "save page" behavior there.
  const saveShortcutRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "s") return
      const save = saveShortcutRef.current
      if (!save) return
      event.preventDefault()
      save()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  // Recovery net: mirrors the doc into localStorage so a closed tab does not
  // eat the preparation. Viewers hydrate it too but never render the banner.
  const { draft, update, discard } = useEditorDraft<PreparationDraftPayload>(`preparation:${sessionId}`)
  const [draftBannerDismissed, setDraftBannerDismissed] = useState(false)
  const docRef = useRef(doc)
  docRef.current = doc
  const kindRef = useRef(kind)
  kindRef.current = kind
  const htmlRef = useRef(html)
  htmlRef.current = html

  const readOnly = (
    <PreparationReadOnly
      sessionId={sessionId}
      topic={topic}
      showCopy={showCopy}
      upcoming={upcoming}
      contentJson={contentJson}
      publishedAt={publishedAt}
      savedKind={savedKind}
      savedInteractiveHtml={savedInteractiveHtml}
      preparationState={preparationState}
      attachments={attachments}
      viewerPerson={viewerPerson}
      people={participants.people}
    />
  )
  if (!canEdit) return readOnly

  // The announcement links to what others will see, so it waits for a saved, non-empty preparation.
  const isSavedWithContent =
    Boolean(publishedAt) &&
    ((savedKind === "interactive" && Boolean(savedInteractiveHtml)) ||
      (contentJson !== null && contentTextFromJson(contentJson) !== ""))

  async function saveNow() {
    setPending(true)
    const saving = docRef.current
    const savingKind = kindRef.current
    const savingHtml = htmlRef.current
    try {
      const res = await fetch(`/api/training-sessions/${sessionId}/preparation`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contentJson: saving,
          kind: savingKind,
          interactiveHtml: savingKind === "interactive" ? savingHtml : null,
        }),
      })
      const body = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        toast.error(body.error ?? SAVE_ERROR_MESSAGE)
        return
      }
      // The saved content is safely on the server; the local draft is redundant
      // unless the person kept typing while the save was in flight.
      if (
        JSON.stringify(docRef.current) === JSON.stringify(saving) &&
        kindRef.current === savingKind &&
        htmlRef.current === savingHtml
      ) {
        discard()
      }
      toast.success(SAVE_SUCCESS_MESSAGE)
      router.refresh()
    } catch {
      toast.error(SAVE_ERROR_MESSAGE)
    } finally {
      setPending(false)
    }
  }

  function handleSaveClick() {
    // The Uložit button is disabled while saving, but the keyboard shortcut
    // bypasses it — guard here instead of at each caller.
    if (pending) return
    // Same rules the API enforces (Claude links, page code, summary) — checked first, so a
    // Claude link never reaches the "Uložit jen odkaz" escape below.
    const invalid = checkPreparationInput({ kind, contentJson: doc, interactiveHtml: html })
    if (invalid === CLAUDE_LINK_MESSAGE) {
      setClaudeDialogRequested(true)
      return
    }
    if (invalid) {
      toast.error(invalid)
      return
    }
    if (kind === "rich" && isLinkOnlyPreparation(doc)) {
      setLinkWarningOpen(true)
      return
    }
    void saveNow()
  }

  // The window shortcut goes through the same path as the Uložit button, so
  // the link-only warning still applies. Assigned during render like the
  // editor's own callback refs (onChangeRef in TiptapEditor).
  saveShortcutRef.current = handleSaveClick

  function handleConfirmLinkOnly() {
    setLinkWarningOpen(false)
    void saveNow()
  }

  // Live nudge: flags a link-only draft under the editor, before saving even comes up.
  // The modal on save stays as the backstop.
  const claudeLink = findBlockedClaudeLink(doc)
  const showLinkHint = kind === "rich" && claudeLink === null && isLinkOnlyPreparation(doc)
  const linkHref = showLinkHint ? findPreparationLink(doc) : null
  const showDraftBanner = draft !== null && !draftBannerDismissed && isDraftNewerThan(draft, publishedAt)
  const safeDraftPayload = draft !== null ? sanitizePreparationDraft(draft.payload) : null

  function switchKind(next: PreparationKind) {
    setKind(next)
    update({ contentJson: docRef.current, kind: next, interactiveHtml: htmlRef.current })
  }

  const textEditor = (
    <TiptapEditor
      key={editorKey}
      initialContent={doc}
      onChange={(json) => {
        setDoc(json)
        update({ contentJson: json, kind: kindRef.current, interactiveHtml: htmlRef.current })
        // The restore offer shows a frozen snapshot; once the person edits
        // over it, the offer is withdrawn. The draft keeps updating.
        setDraftBannerDismissed(true)
      }}
      placeholder="Co je potřeba si připravit, přečíst nebo promyslet předem?"
    />
  )
  const claudeDialogOpen =
    claudeDialogRequested || (kind === "rich" && claudeLink !== null && claudeLink !== dismissedClaudeLink)
  const claudeNote = claudeLink !== null && (
    <div role="alert" className="flex flex-col gap-3 rounded-lg bg-warning/10 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 size-4 shrink-0 text-warning-strong" aria-hidden />
        <div className="space-y-0.5">
          <p className="text-sm font-medium text-warning-strong">Artefakt z Clauda časem zmizí</p>
          <p className="text-sm text-muted-foreground">Ať příprava zůstane v historii TS, nahraj ho jako interaktivní přípravu, nebo sem vlož text.</p>
        </div>
      </div>
      <Button variant="outline" size="sm" onClick={() => setClaudeDialogRequested(true)} className="self-start sm:self-auto">
        Proč a co místo toho?
      </Button>
    </div>
  )

  const hasUnsavedChanges =
    kind !== savedKind ||
    (kind === "interactive"
      ? html !== (savedInteractiveHtml ?? "")
      : JSON.stringify(doc) !== JSON.stringify(contentJson ?? EMPTY_DOC))

  function handleKindChange(value: PreparationKind) {
    if (value === kind) return
    const dropsContent = value === "rich" ? html.trim() !== "" : contentTextFromJson(docRef.current) !== ""
    if (dropsContent) {
      setPendingKind(value)
      return
    }
    switchKind(value)
  }

  // The big kind cards are for the first decision only; once something exists the kind is a quiet menu.
  const nothingSaved = !savedInteractiveHtml && (contentJson === null || contentTextFromJson(contentJson) === "")
  const showKindCards = nothingSaved && !(kind === "interactive" && html.trim() !== "")
  const kindMenu = <PreparationKindMenu value={kind} onChange={handleKindChange} />
  const saveButton = (
    <Button size="sm" disabled={pending} onClick={handleSaveClick} title="Uložit (Ctrl+S)">
      Uložit
    </Button>
  )

  if (viewAsOthers) {
    return (
      <div className="space-y-4">
        <div className="flex flex-col gap-3 rounded-lg bg-muted/50 p-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <Eye className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              Takhle uloženou přípravu vidí ostatní.
              {hasUnsavedChanges && " Neuložené změny se tu zatím neukazují."}
            </span>
          </p>
          <Button size="sm" variant="outline" onClick={() => setViewAsOthers(false)} className="self-start sm:self-auto">
            <Pencil className="size-4" aria-hidden />
            Upravit
          </Button>
        </div>
        {readOnly}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        {showDraftBanner && draft !== null && safeDraftPayload !== null && (
          <DraftRecoveryBanner
            savedAt={draft.savedAt}
            wordCount={safeDraftPayload !== null ? countWords(contentTextFromJson(safeDraftPayload.contentJson)) : undefined}
            onRestore={() => {
              setDoc(normalizeContentJson(safeDraftPayload.contentJson))
              setKind(safeDraftPayload.kind ?? "rich")
              setHtml(safeDraftPayload.interactiveHtml ?? "")
              setEditorKey((key) => key + 1)
              setDraftBannerDismissed(true)
            }}
            onDiscard={() => {
              discard()
              setDraftBannerDismissed(true)
            }}
          />
        )}
        {showKindCards && <PreparationKindPicker value={kind} onChange={handleKindChange} />}
        {kind === "interactive" ? (
          <InteractivePreparationEditor
            sessionId={sessionId}
            topic={topic}
            participants={participants}
            onClaudeLink={() => setClaudeDialogRequested(true)}
            viewer={viewerPerson}
            html={html}
            onHtmlChange={(next) => {
              setHtml(next)
              update({ contentJson: docRef.current, kind: "interactive", interactiveHtml: next })
              setDraftBannerDismissed(true)
            }}
            initialState={preparationState}
            leading={showKindCards ? undefined : kindMenu}
            saveButton={saveButton}
          />
        ) : (
          <>
            {!showKindCards && kindMenu}
            {textEditor}
            {claudeNote}
            {showLinkHint && (
              <div role="note" aria-label="Příprava je zatím jen odkaz" className="space-y-3 rounded-lg bg-warning/10 p-4">
                <div className="flex items-start gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-warning/15 text-warning-strong">
                    <Link2Off className="size-4" aria-hidden />
                  </span>
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-warning-strong">Zatím je tu jen odkaz</p>
                    <p className="text-sm text-muted-foreground">
                      Stejně jako eseje i příprava patří přímo do Tappky, ať ji mají všichni po ruce i za rok. Přenést
                      ji zabere pár vteřin:
                    </p>
                  </div>
                </div>
                <div className="sm:pl-11">
                  <LinkOnlyPreparationSteps href={linkHref} />
                </div>
              </div>
            )}
          </>
        )}
        {kind === "rich" && (
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">Uloženou přípravu uvidí všichni, kdo si TS otevřou.</p>
            <div className="flex flex-wrap gap-2 self-start sm:self-auto">
              <Button variant="ghost" size="sm" onClick={() => setViewAsOthers(true)}>
                <Eye className="size-4" aria-hidden />
                Jak to vidí ostatní
              </Button>
              {saveButton}
            </div>
          </div>
        )}
      </div>
      <AlertDialog open={linkWarningOpen} onOpenChange={setLinkWarningOpen}>
        <AlertDialogContent>
          <div className="pt-2">
            <PreparationMoveIllustration />
          </div>
          <AlertDialogHeader>
            <AlertDialogTitle>Vložit přípravu rovnou do Tappky?</AlertDialogTitle>
            <AlertDialogDescription>
              V přípravě je jen odkaz na dokument mimo Tappku. Ostatní ho musí otevírat bokem, a když se změní
              přístup nebo dokument zmizí, z historie TS zmizí i příprava. Odkaz klidně nech pod textem jako
              zdroj.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="rounded-lg bg-muted/50 p-3">
            <LinkOnlyPreparationSteps href={linkHref} />
          </div>
          {/* Primary last: right on desktop, on top in the mobile drawer (its footer is column-reversed). */}
          <AlertDialogFooter>
            <AlertDialogAction variant="ghost" onClick={handleConfirmLinkOnly}>
              Uložit jen odkaz
            </AlertDialogAction>
            <AlertDialogCancel variant="default">Doplním text sem</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={pendingKind !== null} onOpenChange={(open) => !open && setPendingKind(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{pendingKind === "rich" ? "Přepnout na text?" : "Přepnout na interaktivní?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingKind === "rich"
                ? "Po uložení jako text se interaktivní stránka z přípravy smaže. Odpovědi lidí zůstanou uložené, kdyby se stránka vrátila."
                : "Interaktivní příprava je jen nahraná stránka. Po uložení se současný text přípravy smaže."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              variant="ghost"
              onClick={() => {
                if (pendingKind !== null) switchKind(pendingKind)
                setPendingKind(null)
              }}
            >
              {pendingKind === "rich" ? "Přepnout na text" : "Přepnout na interaktivní"}
            </AlertDialogAction>
            <AlertDialogCancel variant="default">Nechat, jak to je</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <ClaudeLinkDialog
        open={claudeDialogOpen}
        onOpenChange={(open) => {
          if (open) return
          setClaudeDialogRequested(false)
          setDismissedClaudeLink(claudeLink)
        }}
        onCreateInteractive={
          kind === "rich"
            ? () => {
                setClaudeDialogRequested(false)
                setDismissedClaudeLink(claudeLink)
                switchKind("interactive")
              }
            : undefined
        }
      />
      <PreparationAttachments sessionId={sessionId} attachments={attachments} canEdit />
      {isSavedWithContent && (
        <div className="flex flex-col gap-3 rounded-lg bg-muted/50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-success/10 text-success-strong">
              <Megaphone className="size-4" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-medium">Příprava je hotová? Dej týmu vědět</p>
              <p className="text-xs text-muted-foreground">Zkopíruj zprávu s odkazem a vlož ji do Teams.</p>
            </div>
          </div>
          <CopyTeamsMessageButton
            sessionId={sessionId}
            topic={topic}
            startsAt={startsAt}
            endsAt={endsAt}
            facilitatorNames={facilitatorNames}
          />
        </div>
      )}
    </div>
  )
}
