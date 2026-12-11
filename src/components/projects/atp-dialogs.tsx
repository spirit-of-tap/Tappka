"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { BookOpen, Check, Search } from "lucide-react"
import { toast } from "sonner"

import { StorageImage } from "@/components/storage/storage-image"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/responsive-dialog"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { PROJECT_CARD_COPY, PROJECT_LIMITS, PROJECT_MESSAGES } from "@/lib/projects/constants"
import { setEssayLinked } from "@/lib/projects/mutations"
import { normalizeProjectName } from "@/lib/projects/similarity"
import type { EssayRef } from "@/lib/projects/types"
import { createClient } from "@/lib/supabase/client"
import { cn } from "@/lib/utils"

/** Small cover of the essay's book (or a neutral tile for non-book sources). */
export function EssayCover({ essay, className }: { essay: EssayRef; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("flex h-14 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted", className)}
    >
      {essay.bookCover ? (
        <StorageImage storageKey={essay.bookCover} alt="" width={40} height={56} className="size-full object-cover" />
      ) : (
        <BookOpen className="size-4 text-muted-foreground" />
      )}
    </span>
  )
}

interface EssayPickerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: string
  profileId: string
  essays: EssayRef[]
  linkedIds: string[]
}

/** ATP: pick which of your published essays you applied in the project. Each toggle saves at once. */
export function EssayPickerDialog({ open, onOpenChange, projectId, profileId, essays, linkedIds }: EssayPickerDialogProps) {
  const router = useRouter()
  const [query, setQuery] = React.useState("")
  const [linked, setLinked] = React.useState(() => new Set(linkedIds))
  const [pendingId, setPendingId] = React.useState<string | null>(null)
  const changed = React.useRef(false)

  React.useEffect(() => {
    if (open) {
      setLinked(new Set(linkedIds))
      setQuery("")
      changed.current = false
    }
  }, [open, linkedIds])

  const normalized = normalizeProjectName(query)
  const shown = essays.filter(
    (essay) =>
      normalized === "" ||
      normalizeProjectName([essay.title, essay.bookTitle, essay.sourceTitle].filter(Boolean).join(" ")).includes(normalized),
  )

  async function toggle(essay: EssayRef) {
    const next = !linked.has(essay.id)
    setPendingId(essay.id)
    try {
      await setEssayLinked(createClient(), projectId, profileId, essay.id, next)
      setLinked((current) => {
        const copy = new Set(current)
        if (next) copy.add(essay.id)
        else copy.delete(essay.id)
        return copy
      })
      changed.current = true
    } catch {
      toast.error(PROJECT_MESSAGES.generic)
    } finally {
      setPendingId(null)
    }
  }

  function handleOpenChange(next: boolean) {
    if (!next && changed.current) router.refresh()
    onOpenChange(next)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Teorie, kterou jsi v projektu použil:a</DialogTitle>
          <DialogDescription>
            Vyber své eseje, jejichž teorii jsi v projektu vyzkoušel:a. Na stránce projektu je uvidí všichni, stejně
            jako eseje v Esejbance.
          </DialogDescription>
        </DialogHeader>

        {essays.length === 0 ? (
          <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
            Zatím nemáš žádnou publikovanou esej. Napiš ji v{" "}
            <Link href="/cteni/prehled" className="font-medium text-primary underline-offset-4 hover:underline">
              Čtení
            </Link>{" "}
            a pak ji sem připoj.
          </p>
        ) : (
          <div className="space-y-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Hledat esej nebo knihu"
                aria-label="Hledat esej nebo knihu"
                className="pl-9"
              />
            </div>
            <ul className="divide-y overflow-hidden rounded-xl border bg-card">
              {shown.map((essay) => {
                const isLinked = linked.has(essay.id)
                return (
                  <li key={essay.id}>
                    <button
                      type="button"
                      onClick={() => void toggle(essay)}
                      disabled={pendingId !== null}
                      aria-pressed={isLinked}
                      className="focus-ring flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-accent disabled:opacity-70"
                    >
                      <EssayCover essay={essay} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{essay.title}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {essay.bookTitle ?? essay.sourceTitle ?? "Nad rámec četby"}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "flex size-6 shrink-0 items-center justify-center rounded-md border",
                          isLinked && "border-primary bg-primary text-primary-foreground",
                        )}
                        aria-hidden
                      >
                        {pendingId === essay.id ? <Spinner className="size-3.5" /> : isLinked && <Check className="size-4" />}
                      </span>
                    </button>
                  </li>
                )
              })}
              {shown.length === 0 && <li className="px-3 py-4 text-sm text-muted-foreground">Nic takového nemáš.</li>}
            </ul>
          </div>
        )}

        <DialogFooter>
          <Button type="button" onClick={() => handleOpenChange(false)}>
            Hotovo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

interface AtpTextDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: string
  profileId: string
  atp: string | null
}

/** ATP in words: how the applied theory worked out in the project (private, like the reflection). */
export function AtpTextDialog({ open, onOpenChange, projectId, profileId, atp }: AtpTextDialogProps) {
  const router = useRouter()
  const [value, setValue] = React.useState(atp ?? "")
  const [saving, setSaving] = React.useState(false)

  React.useEffect(() => {
    if (open) setValue(atp ?? "")
  }, [open, atp])

  async function save(event: React.FormEvent) {
    event.preventDefault()
    setSaving(true)
    try {
      const trimmed = value.trim()
      const { error } = await createClient()
        .from("project_member_reflections")
        .upsert(
          {
            project_id: projectId,
            profile_id: profileId,
            atp: trimmed === "" ? null : trimmed,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "project_id,profile_id" },
        )
      if (error) throw error
      toast.success("ATP uložené")
      onOpenChange(false)
      router.refresh()
    } catch {
      toast.error(PROJECT_MESSAGES.generic)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{PROJECT_CARD_COPY.atp.label}</DialogTitle>
          <DialogDescription>{PROJECT_CARD_COPY.atp.hint}. Vidíš ho jen ty a kouči.</DialogDescription>
        </DialogHeader>
        <form id="atp-form" onSubmit={(event) => void save(event)} className="space-y-2">
          <Label htmlFor="atp-text" className="sr-only">
            {PROJECT_CARD_COPY.atp.label}
          </Label>
          <Textarea
            id="atp-text"
            rows={6}
            value={value}
            maxLength={PROJECT_LIMITS.reflectionMax}
            placeholder="Co konkrétně jsi z teorie vyzkoušel:a, jak, s kým, co se stalo a proč"
            onChange={(event) => setValue(event.target.value)}
          />
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Zrušit
          </Button>
          <Button type="submit" form="atp-form" disabled={saving}>
            {saving && <Spinner className="size-4" />}
            Uložit ATP
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
