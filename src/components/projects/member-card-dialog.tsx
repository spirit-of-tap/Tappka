"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Lock, Users } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog as ResponsiveDialog,
  DialogContent as ResponsiveDialogContent,
  DialogDescription as ResponsiveDialogDescription,
  DialogFooter as ResponsiveDialogFooter,
  DialogHeader as ResponsiveDialogHeader,
  DialogTitle as ResponsiveDialogTitle,
} from "@/components/ui/responsive-dialog"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import type { MemberCardFields } from "@/lib/projects/card-progress"
import { PROJECT_CARD_COPY, PROJECT_LIMITS, PROJECT_MESSAGES } from "@/lib/projects/constants"
import { saveMemberCard } from "@/lib/projects/mutations"
import { fieldErrors, memberCardSchema, type MemberCardInput } from "@/lib/projects/validation"
import { createClient } from "@/lib/supabase/client"

interface MemberCardDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: string
  projectName: string
  profileId: string
  card: MemberCardFields
}

function initialValues(card: MemberCardFields): MemberCardInput {
  return {
    role: card.role ?? "",
    role_description: card.roleDescription ?? "",
    share_percent: card.sharePercent === null ? "" : String(card.sharePercent).replace(".", ","),
    share_czk: card.shareCzk === null ? "" : String(card.shareCzk),
    self_evaluation: card.selfEvaluation ?? "",
    peer_feedback: card.peerFeedback ?? "",
    atp: card.atp ?? "",
  }
}

type TextKey = "role_description" | "self_evaluation" | "peer_feedback" | "atp"

/** The person's own "karta projektu": who sees which part is said right next to it. */
export function MemberCardDialog({ open, onOpenChange, projectId, projectName, profileId, card }: MemberCardDialogProps) {
  const router = useRouter()
  const [values, setValues] = React.useState<MemberCardInput>(() => initialValues(card))
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [saving, setSaving] = React.useState(false)

  React.useEffect(() => {
    if (open) {
      setValues(initialValues(card))
      setErrors({})
    }
  }, [open, card])

  function set(key: keyof MemberCardInput, value: string) {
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
    const parsed = memberCardSchema.safeParse(values)
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error))
      return
    }
    setSaving(true)
    try {
      await saveMemberCard(createClient(), projectId, profileId, parsed.data)
      toast.success("Karta projektu uložená")
      onOpenChange(false)
      router.refresh()
    } catch {
      toast.error(PROJECT_MESSAGES.generic)
    } finally {
      setSaving(false)
    }
  }

  function textArea(key: TextKey, copy: { label: string; placeholder: string }, max: number, rows = 4) {
    const id = `card-${key}`
    return (
      <div className="space-y-2">
        <Label htmlFor={id}>{copy.label}</Label>
        <Textarea
          id={id}
          rows={rows}
          value={values[key]}
          maxLength={max}
          placeholder={copy.placeholder}
          onChange={(event) => set(key, event.target.value)}
          aria-invalid={errors[key] !== undefined}
        />
        {errors[key] && <p className="text-sm text-destructive">{errors[key]}</p>}
      </div>
    )
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Moje karta: {projectName}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Tvoje role a reflexe v projektu, jako karta projektu v individuálním portfoliu. Odpracované hodiny se
            berou z Času.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <form id="member-card-form" onSubmit={(event) => void save(event)} noValidate className="space-y-6">
          <section aria-labelledby="card-public" className="space-y-4">
            <h3 id="card-public" className="flex items-center gap-2 text-sm font-semibold">
              <Users className="size-4 text-muted-foreground" aria-hidden />
              Role, uvidí ji celá komunita
            </h3>
            <div className="space-y-2">
              <Label htmlFor="card-role">{PROJECT_CARD_COPY.role.label}</Label>
              <Input
                id="card-role"
                value={values.role}
                maxLength={PROJECT_LIMITS.roleMax}
                placeholder={PROJECT_CARD_COPY.role.placeholder}
                onChange={(event) => set("role", event.target.value)}
              />
            </div>
            {textArea("role_description", PROJECT_CARD_COPY.roleDescription, PROJECT_LIMITS.roleDescriptionMax, 3)}
          </section>

          <section aria-labelledby="card-share" className="space-y-4">
            <h3 id="card-share" className="flex items-center gap-2 text-sm font-semibold">
              <Lock className="size-4 text-muted-foreground" aria-hidden />
              Podíl na výnosu, uvidí ho lidé z projektu a kouči
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="card-share-percent">{PROJECT_CARD_COPY.sharePercent.label}</Label>
                <Input
                  id="card-share-percent"
                  inputMode="decimal"
                  value={values.share_percent}
                  placeholder="Např. 25"
                  onChange={(event) => set("share_percent", event.target.value)}
                  aria-invalid={errors.share_percent !== undefined}
                />
                {errors.share_percent && <p className="text-sm text-destructive">{errors.share_percent}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="card-share-czk">{PROJECT_CARD_COPY.shareCzk.label}</Label>
                <Input
                  id="card-share-czk"
                  inputMode="numeric"
                  value={values.share_czk}
                  placeholder="Např. 30 000"
                  onChange={(event) => set("share_czk", event.target.value)}
                  aria-invalid={errors.share_czk !== undefined}
                />
                {errors.share_czk && <p className="text-sm text-destructive">{errors.share_czk}</p>}
              </div>
            </div>
          </section>

          <section aria-labelledby="card-private" className="space-y-4 rounded-2xl border border-dashed p-4">
            <h3 id="card-private" className="flex items-center gap-2 text-sm font-semibold">
              <Lock className="size-4 text-muted-foreground" aria-hidden />
              Reflexe, uvidíš ji jen ty a kouči
            </h3>
            {textArea("self_evaluation", PROJECT_CARD_COPY.selfEvaluation, PROJECT_LIMITS.reflectionMax)}
            {textArea("peer_feedback", PROJECT_CARD_COPY.peerFeedback, PROJECT_LIMITS.reflectionMax)}
            <div className="space-y-1">
              {textArea("atp", PROJECT_CARD_COPY.atp, PROJECT_LIMITS.reflectionMax, 5)}
              <p className="text-xs text-muted-foreground">{PROJECT_CARD_COPY.atp.hint}</p>
            </div>
          </section>
        </form>

        <ResponsiveDialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Zrušit
          </Button>
          <Button type="submit" form="member-card-form" disabled={saving}>
            {saving && <Spinner className="size-4" />}
            Uložit kartu
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
