"use client"

import { useState } from "react"
import { Ellipsis, Goal, Lightbulb, Link2, Pencil, Trash2, UserRound } from "lucide-react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/responsive-dialog"
import { formatCrossDateTime, needsReflection } from "@/lib/crossfertilizations/rows"
import { CROSS_KIND_LABELS } from "@/lib/crossfertilizations/types"
import type { CrossRow as CrossRowData, Crossfertilization } from "@/lib/crossfertilizations/types"
import { createClient } from "@/lib/supabase/client"

import { CrossForm } from "./cross-form"

export const MISSING_REFLECTION_LABEL = "Doplň reflexi"

interface CrossRowProps {
  row: CrossRowData
  profileId: string
  onSaved: (entry: Crossfertilization) => void
  onDeleted: (entryId: string) => void
}

/**
 * One cross, expandable in place. TS crosses can only be edited (their reflection);
 * they disappear by leaving the TS. Manual crosses can also be deleted.
 */
export function CrossRow({ row, profileId, onSaved, onDeleted }: CrossRowProps) {
  const [expanded, setExpanded] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const isManual = row.trainingSessionId == null
  const missing = needsReflection(row)
  const title = row.topic ?? CROSS_KIND_LABELS[row.kind]

  async function handleDelete() {
    if (!row.entryId) return
    setDeleting(true)
    try {
      const { error } = await createClient().from("crossfertilizations").delete().eq("id", row.entryId)
      if (error) throw error
      toast.success("Cross smazán")
      onDeleted(row.entryId)
    } catch {
      toast.error("Nepodařilo se smazat cross")
    } finally {
      setDeleting(false)
    }
  }

  function handleSaved(entry: Crossfertilization) {
    setEditOpen(false)
    onSaved(entry)
  }

  return (
    <div>
      <div className="flex items-center gap-3 rounded-lg py-2 pr-1 transition-colors hover:bg-accent/50">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="focus-ring flex min-w-0 flex-1 flex-col gap-1 rounded-lg text-left"
        >
          <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <span className="min-w-0 truncate text-sm font-medium">{title}</span>
            <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-xs tabular-nums text-muted-foreground">
              {formatCrossDateTime(row.startsAt, row.endsAt)}
            </span>
          </span>
          <span className="min-w-0 truncate text-xs text-muted-foreground">
            {[CROSS_KIND_LABELS[row.kind], row.hostTeam].filter(Boolean).join(" · ")}
          </span>
        </button>
        {missing && (
          <Badge variant="outline" className="shrink-0 border-transparent bg-warning/10 text-warning-strong">
            {MISSING_REFLECTION_LABEL}
          </Badge>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="size-8 shrink-0 text-muted-foreground" aria-label="Další akce">
              <Ellipsis className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setEditOpen(true)}>
              <Pencil className="size-4" />
              {missing ? "Doplnit" : "Upravit"}
            </DropdownMenuItem>
            {isManual && (
              // preventDefault keeps the menu open until the AlertDialog takes focus.
              <DropdownMenuItem
                variant="destructive"
                onSelect={(event) => {
                  event.preventDefault()
                  setDeleteOpen(true)
                }}
              >
                <Trash2 className="size-4" />
                Smazat
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {expanded && (
        <div className="space-y-4 pb-4 pr-1 pt-1">
          <NoteBlock icon={UserRound} label="Kouč:ka" value={row.coach} />
          <NoteBlock icon={Goal} label="Cíl" value={row.goal} />
          <NoteBlock icon={Lightbulb} label="Co jsem si odnesl:a" value={row.takeaway} />
          <NoteBlock icon={Link2} label="Propojení s Learning Contractem" value={row.learningContractLink} />
          {!isManual && (
            <p className="text-xs text-muted-foreground">
              Cross se přidal sám z TS, na které ses přihlásil:a. Zmizí, když se z TS odhlásíš.
            </p>
          )}
        </div>
      )}

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{isManual ? "Upravit cross" : "Reflexe crossu"}</DialogTitle>
          </DialogHeader>
          <CrossForm profileId={profileId} row={row} onSuccess={handleSaved} onCancel={() => setEditOpen(false)} />
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Smazat cross?</AlertDialogTitle>
            <AlertDialogDescription>Cross „{title}“ zmizí z tvé tabulky crossů.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Zrušit</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleting}
            >
              {deleting ? "Mažu…" : "Smazat"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function NoteBlock({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string | null
}) {
  return (
    <div className="flex gap-2.5">
      <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted">
        <Icon className="size-3.5 text-muted-foreground" />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className={value ? "whitespace-pre-wrap text-sm" : "text-sm text-muted-foreground"}>{value ?? "Nevyplněno"}</p>
      </div>
    </div>
  )
}
