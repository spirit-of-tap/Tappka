"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Target } from "lucide-react"
import { toast } from "sonner"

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
import type { Premotorola } from "@/lib/projects/card-progress"
import { LEARNING_LIMITS, POSTMOTOROLA_QUESTIONS, PROJECT_MESSAGES } from "@/lib/projects/constants"
import { createPostmotorola, updatePostmotorola } from "@/lib/projects/mutations"
import type { ProjectPostmotorola } from "@/lib/projects/types"
import { fieldErrors, postmotorolaSchema, type PostmotorolaInput } from "@/lib/projects/validation"
import { createClient } from "@/lib/supabase/client"

interface PostmotorolaDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: string
  profileId: string
  /** The person's Premotorola, shown alongside: what was planned vs. what happened. */
  premotorola: Premotorola
  /** Editing an existing one; `null` writes a new Postmotorola. */
  postmotorola: ProjectPostmotorola | null
}

function todayKey(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Prague" })
}

function initialValues(postmotorola: ProjectPostmotorola | null): PostmotorolaInput {
  return {
    milestone: postmotorola?.milestone ?? "",
    occurred_on: postmotorola?.occurred_on ?? todayKey(),
    went_well: postmotorola?.went_well ?? "",
    went_badly: postmotorola?.went_badly ?? "",
    learned: postmotorola?.learned ?? "",
    do_better: postmotorola?.do_better ?? "",
    into_practice: postmotorola?.into_practice ?? "",
  }
}

/** Postmotorola after a milestone: the five Team Academy questions, with the plan from the Premotorola beside them. */
export function PostmotorolaDialog({
  open,
  onOpenChange,
  projectId,
  profileId,
  premotorola,
  postmotorola,
}: PostmotorolaDialogProps) {
  const router = useRouter()
  const [values, setValues] = React.useState<PostmotorolaInput>(() => initialValues(postmotorola))
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [saving, setSaving] = React.useState(false)
  const plan = [
    ["Cíl učení", premotorola.learningGoals],
    ["Podle čeho poznáš úspěch", premotorola.successCriteria],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]))

  React.useEffect(() => {
    if (open) {
      setValues(initialValues(postmotorola))
      setErrors({})
    }
  }, [open, postmotorola])

  function set(key: keyof PostmotorolaInput, value: string) {
    setValues((current) => ({ ...current, [key]: value }))
    setErrors((current) => {
      if (!(key in current)) return current
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  async function save(event: React.FormEvent) {
    event.preventDefault()
    const parsed = postmotorolaSchema.safeParse(values)
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error))
      return
    }
    setSaving(true)
    try {
      const supabase = createClient()
      if (postmotorola) await updatePostmotorola(supabase, postmotorola.id, parsed.data)
      else await createPostmotorola(supabase, projectId, profileId, parsed.data)
      toast.success("Postmotorola uložená")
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
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{postmotorola ? "Upravit Postmotorolu" : "Nová Postmotorola"}</DialogTitle>
          <DialogDescription>
            Ohlédni se za milníkem projektu: akcí, dodávkou zákazníkovi, koncem sezóny nebo celým projektem. Vidíš ji
            jen ty a kouči.
          </DialogDescription>
        </DialogHeader>

        <form id="postmotorola-form" onSubmit={(event) => void save(event)} noValidate className="space-y-4">
          {plan.length > 0 && (
            <aside className="space-y-2 rounded-xl border border-dashed bg-muted/40 p-3 text-sm" aria-label="Tvoje Premotorola">
              <p className="flex items-center gap-2 font-medium">
                <Target className="size-4 text-muted-foreground" aria-hidden />
                Tvůj plán z Premotoroly
              </p>
              {plan.map(([label, text]) => (
                <p key={label} className="text-muted-foreground">
                  <span className="font-medium text-foreground">{label}:</span> {text}
                </p>
              ))}
            </aside>
          )}

          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_10rem]">
            <div className="space-y-2">
              <Label htmlFor="post-milestone">Po čem reflexi píšeš</Label>
              <Input
                id="post-milestone"
                value={values.milestone}
                maxLength={LEARNING_LIMITS.milestoneMax}
                placeholder="Např. první festival, uzavření semestru, předání zakázky"
                onChange={(event) => set("milestone", event.target.value)}
                aria-invalid={errors.milestone !== undefined}
              />
              {errors.milestone && <p className="text-sm text-destructive">{errors.milestone}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="post-date">Kdy</Label>
              <Input
                id="post-date"
                type="date"
                value={values.occurred_on}
                onChange={(event) => set("occurred_on", event.target.value)}
                aria-invalid={errors.occurred_on !== undefined}
              />
              {errors.occurred_on && <p className="text-sm text-destructive">{errors.occurred_on}</p>}
            </div>
          </div>

          {POSTMOTOROLA_QUESTIONS.map((question) => (
            <div key={question.key} className="space-y-2">
              <Label htmlFor={`post-${question.key}`}>{question.label}</Label>
              <Textarea
                id={`post-${question.key}`}
                rows={3}
                value={values[question.key]}
                maxLength={LEARNING_LIMITS.postmotorolaMax}
                onChange={(event) => set(question.key, event.target.value)}
                aria-invalid={errors[question.key] !== undefined}
              />
              {errors[question.key] && <p className="text-sm text-destructive">{errors[question.key]}</p>}
            </div>
          ))}
        </form>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Zrušit
          </Button>
          <Button type="submit" form="postmotorola-form" disabled={saving}>
            {saving && <Spinner className="size-4" />}
            Uložit Postmotorolu
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
