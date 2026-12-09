"use client"

import * as React from "react"
import { Lock, PenLine } from "lucide-react"

import { Button } from "@/components/ui/button"
import { formatMissingParts, memberCardProgress, type MemberCardFields } from "@/lib/projects/card-progress"
import { PROJECT_CARD_COPY } from "@/lib/projects/constants"
import { formatCzk, formatSharePercent, formatTrackedHours } from "@/lib/projects/format"

import { MemberCardDialog } from "./member-card-dialog"

interface MyCardSectionProps {
  projectId: string
  projectName: string
  profileId: string
  card: MemberCardFields
  trackedMs: number
}

function CardField({ label, value, empty = "Zatím nevyplněno" }: { label: string; value: string | null; empty?: string }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className={value ? "whitespace-pre-line text-sm leading-relaxed" : "text-sm text-muted-foreground italic"}>
        {value ?? empty}
      </dd>
    </div>
  )
}

/** The viewer's own project card: filled-in parts, what is missing, and the editor. */
export function MyCardSection({ projectId, projectName, profileId, card, trackedMs }: MyCardSectionProps) {
  const [open, setOpen] = React.useState(false)
  const progress = memberCardProgress(card)
  const complete = progress.missing.length === 0
  const share = [
    card.sharePercent !== null ? formatSharePercent(card.sharePercent) : null,
    card.shareCzk !== null ? formatCzk(card.shareCzk) : null,
  ]
    .filter((part): part is string => part !== null)
    .join(", ")

  return (
    <section aria-labelledby="my-card-title" className="space-y-4 rounded-2xl border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 id="my-card-title" className="font-heading text-lg font-bold">
            Moje karta projektu
          </h2>
          <p className="text-sm text-muted-foreground">
            {complete
              ? "Karta je vyplněná. Vrať se k ní, až se v projektu něco změní."
              : `Vyplněno ${progress.filled} z ${progress.total}. ${formatMissingParts(progress.missing)}`}
          </p>
        </div>
        <Button onClick={() => setOpen(true)} variant={complete ? "outline" : "default"}>
          <PenLine aria-hidden />
          {progress.filled === 0 ? "Vyplnit kartu" : "Upravit kartu"}
        </Button>
      </div>

      <div
        className="h-1.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label="Vyplnění karty projektu"
        aria-valuemin={0}
        aria-valuemax={progress.total}
        aria-valuenow={progress.filled}
      >
        <div
          className={complete ? "h-full rounded-full bg-success" : "h-full rounded-full bg-primary"}
          style={{ width: `${Math.round((progress.filled / progress.total) * 100)}%` }}
        />
      </div>

      <dl className="grid gap-4 sm:grid-cols-3">
        <CardField label={PROJECT_CARD_COPY.role.label} value={card.role} />
        <CardField label="Odpracováno (z Času)" value={formatTrackedHours(trackedMs)} />
        <CardField label="Vlastní podíl" value={share === "" ? null : share} />
      </dl>
      <dl>
        <CardField label={PROJECT_CARD_COPY.roleDescription.label} value={card.roleDescription} />
      </dl>

      <div className="space-y-4 rounded-xl border border-dashed p-4">
        <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <Lock className="size-3.5" aria-hidden />
          Vidíš jen ty a kouči
        </p>
        <dl className="grid gap-4 md:grid-cols-3">
          <CardField label={PROJECT_CARD_COPY.selfEvaluation.label} value={card.selfEvaluation} />
          <CardField label={PROJECT_CARD_COPY.peerFeedback.label} value={card.peerFeedback} />
          <CardField label={PROJECT_CARD_COPY.atp.label} value={card.atp} />
        </dl>
      </div>

      <MemberCardDialog
        open={open}
        onOpenChange={setOpen}
        projectId={projectId}
        projectName={projectName}
        profileId={profileId}
        card={card}
      />
    </section>
  )
}
