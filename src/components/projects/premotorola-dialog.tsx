"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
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
import type { Premotorola } from "@/lib/projects/card-progress"
import { LEARNING_LIMITS, PREMOTOROLA_QUESTIONS, PROJECT_MESSAGES } from "@/lib/projects/constants"
import { savePremotorola } from "@/lib/projects/mutations"
import { fieldErrors, premotorolaSchema, type PremotorolaInput } from "@/lib/projects/validation"
import { createClient } from "@/lib/supabase/client"

interface PremotorolaDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: string
  projectName: string
  profileId: string
  premotorola: Premotorola
}

function initialValues(premotorola: Premotorola): PremotorolaInput {
  return {
    pre_learning_goals: premotorola.learningGoals ?? "",
    pre_theory: premotorola.theory ?? "",
    pre_skills: premotorola.skills ?? "",
    pre_success_criteria: premotorola.successCriteria ?? "",
  }
}

/** Premotorola: before (or at the start of) the project, what it should give the person's learning. */
export function PremotorolaDialog({ open, onOpenChange, projectId, projectName, profileId, premotorola }: PremotorolaDialogProps) {
  const router = useRouter()
  const [values, setValues] = React.useState<PremotorolaInput>(() => initialValues(premotorola))
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [saving, setSaving] = React.useState(false)

  React.useEffect(() => {
    if (open) {
      setValues(initialValues(premotorola))
      setErrors({})
    }
  }, [open, premotorola])

  async function save(event: React.FormEvent) {
    event.preventDefault()
    const parsed = premotorolaSchema.safeParse(values)
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error))
      return
    }
    setSaving(true)
    try {
      await savePremotorola(createClient(), projectId, profileId, parsed.data)
      toast.success("Premotorola uložená")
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
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Premotorola: {projectName}</DialogTitle>
          <DialogDescription>
            Než se do projektu pustíš naplno, ujasni si, co ti má dát pro tvoje učení. Vidíš ji jen ty a kouči a po
            milnících se k ní vrátíš v Postmotorole.
          </DialogDescription>
        </DialogHeader>
        <form id="premotorola-form" onSubmit={(event) => void save(event)} noValidate className="space-y-4">
          {PREMOTOROLA_QUESTIONS.map((question) => (
            <div key={question.column} className="space-y-2">
              <Label htmlFor={`pre-${question.column}`}>{question.label}</Label>
              <Textarea
                id={`pre-${question.column}`}
                rows={3}
                value={values[question.column]}
                maxLength={LEARNING_LIMITS.premotorolaMax}
                placeholder={question.placeholder}
                onChange={(event) => setValues((current) => ({ ...current, [question.column]: event.target.value }))}
                aria-invalid={errors[question.column] !== undefined}
              />
              {errors[question.column] && <p className="text-sm text-destructive">{errors[question.column]}</p>}
            </div>
          ))}
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Zrušit
          </Button>
          <Button type="submit" form="premotorola-form" disabled={saving}>
            {saving && <Spinner className="size-4" />}
            Uložit Premotorolu
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
