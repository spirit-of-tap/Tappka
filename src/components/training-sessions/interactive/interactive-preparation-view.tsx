"use client"

import { Lock, RotateCcw } from "lucide-react"
import { useId, useMemo, useState, type ReactNode } from "react"
import { toast } from "sonner"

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
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  PREPARATION_PERSON_ROLES,
  toPagePerson,
  type NamedPreparationPerson,
  type PreparationPersonRole,
} from "@/lib/training-sessions/interactive/people"
import type { PreparationStateData } from "@/lib/training-sessions/interactive/state"
import { cn } from "@/lib/utils"

import { ArtifactFrame } from "./artifact-frame"
import { usePreparationStateSaver } from "./use-preparation-state"

const EMPTY_STATE: PreparationStateData = {}
const NO_PEOPLE: NamedPreparationPerson[] = []
const PHONE_WIDTH = 375

export type PreviewDevice = "desktop" | "mobile"

const ROLE_GROUP_LABELS: Record<PreparationPersonRole, string> = {
  facilitace: "Facilitace",
  tym: "Tým",
  cross: "Crossy",
  host: "Hosté",
}

interface InteractivePreparationViewProps {
  sessionId: string
  html: string
  initialState: PreparationStateData
  /** "mobile" frames the page as a phone (editor preview). */
  device?: PreviewDevice
  onOverflowChange?: (overflow: boolean) => void
  /** Who is looking; null when unknown (the page then shows its general version). */
  viewer?: NamedPreparationPerson | null
  /** Everyone coming to the TS, for the "Pro" switcher. */
  people?: NamedPreparationPerson[]
  /** Left end of the bar (the editor puts the kind menu here). */
  leading?: ReactNode
  /** Right end of the bar, before „Začít znovu“ (the editor puts its page tools and Uložit here). */
  actions?: ReactNode
}

/**
 * The interactive page with one slim bar above it — the same for viewers and
 * the facilitator's editor, so what facilitators edit is what everyone sees.
 */
export function InteractivePreparationView({
  sessionId,
  html,
  initialState,
  device = "desktop",
  onOverflowChange,
  viewer = null,
  people = NO_PEOPLE,
  leading,
  actions,
}: InteractivePreparationViewProps) {
  const { save, reset } = usePreparationStateSaver(sessionId)
  // Frozen seed: later server refreshes must not restart the page. Replaced only by "Začít znovu".
  const [seed, setSeed] = useState(initialState)
  const [generation, setGeneration] = useState(0)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetting, setResetting] = useState(false)
  const labelId = useId()
  const [perspective, setPerspective] = useState<string | null>(viewer?.key ?? null)
  // Only pages with per-person content ask for the switcher (tappka.personalize()).
  const [personalized, setPersonalized] = useState(false)

  // The viewer is always an option, even as a guest outside the participant list.
  const options = useMemo(
    () => (viewer && !people.some((person) => person.key === viewer.key) ? [viewer, ...people] : people),
    [viewer, people],
  )
  const pagePeople = useMemo(() => options.map(toPagePerson), [options])
  const shownPerson = options.find((person) => person.key === perspective) ?? null
  const viewingOther = viewer !== null && perspective !== null && perspective !== viewer.key
  const showSwitcher = personalized && viewer !== null && options.length > 1

  async function handleReset() {
    setResetting(true)
    const ok = await reset()
    setResetting(false)
    setResetOpen(false)
    if (!ok) {
      toast.error("Odpovědi se nepodařilo smazat")
      return
    }
    setSeed(EMPTY_STATE)
    setGeneration((value) => value + 1)
    toast.success("Začínáš znovu")
  }

  const frame = (
    <ArtifactFrame
      // Each reset remounts the page from scratch.
      key={generation}
      html={html}
      initialState={seed}
      onStateChange={save}
      onOverflowChange={onOverflowChange}
      onPersonalized={() => setPersonalized(true)}
      viewer={viewer ? toPagePerson(viewer) : null}
      people={pagePeople}
      perspective={perspective}
      width={device === "mobile" ? PHONE_WIDTH : undefined}
      className={cn(device === "mobile" ? "rounded-[1.4rem] border-0" : "rounded-none border-0")}
    />
  )

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-3 py-2">
        {leading}
        {showSwitcher ? (
          <div className="flex items-center gap-2">
            <span id={labelId} className="text-sm text-muted-foreground">
              Pro
            </span>
            <Select value={perspective ?? viewer.key} onValueChange={setPerspective}>
              <SelectTrigger size="sm" className="min-w-44" aria-labelledby={labelId}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PREPARATION_PERSON_ROLES.map((role) => {
                  const group = options.filter((person) => person.role === role)
                  if (group.length === 0) return null
                  return (
                    <SelectGroup key={role}>
                      <SelectLabel>{ROLE_GROUP_LABELS[role]}</SelectLabel>
                      {group.map((person) => (
                        <SelectItem key={person.key} value={person.key}>
                          {person.key === viewer.key ? `${person.name} (ty)` : person.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  )
                })}
              </SelectContent>
            </Select>
          </div>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="size-3.5" aria-hidden />
            Odpovědi se ukládají a vidíš je jen ty
          </span>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-1">
          {actions}
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setResetOpen(true)}
            aria-label="Začít znovu"
            title="Začít znovu – smaže tvoje odpovědi"
            className="text-muted-foreground"
          >
            <RotateCcw className="size-4" aria-hidden />
          </Button>
        </div>
      </div>

      {viewingOther && shownPerson && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-info/10 px-3 py-1.5 text-xs text-chart-3-strong">
          <span>
            Prohlížíš verzi pro {shownPerson.name}. Vyplňovat můžeš jen ve své, odpovědi se ukládají jen tobě.
          </span>
          <Button variant="link" size="sm" className="h-auto p-0 text-xs text-chart-3-strong" onClick={() => setPerspective(viewer.key)}>
            Zpět na moji
          </Button>
        </div>
      )}

      {device === "mobile" ? (
        <div className="flex justify-center bg-muted/50 px-2 py-6">
          <div className="w-fit max-w-full rounded-[2rem] border-[6px] border-foreground/15 bg-background shadow-sm">
            {frame}
          </div>
        </div>
      ) : (
        frame
      )}

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Začít znovu?</AlertDialogTitle>
            <AlertDialogDescription>
              Smažou se všechny tvoje odpovědi v této přípravě, na všech zařízeních. Ostatních se to netýká.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Ponechat</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={resetting} onClick={() => void handleReset()}>
              Smazat odpovědi
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
