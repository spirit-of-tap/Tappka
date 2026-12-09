import { CircleCheck, PenLine } from "lucide-react"

import { formatMissingParts, memberCardProgress, type MemberCardFields } from "@/lib/projects/card-progress"

export const MY_CARD_ANCHOR = "moje-karta"

interface MyCardNudgeProps {
  card: MemberCardFields
}

/** Side reminder for members: how far their project card is, with a jump to it. */
export function MyCardNudge({ card }: MyCardNudgeProps) {
  const progress = memberCardProgress(card)
  const complete = progress.missing.length === 0

  return (
    <a
      href={`#${MY_CARD_ANCHOR}`}
      className="focus-ring group block space-y-3 rounded-2xl border bg-card p-4 transition-colors hover:bg-accent"
    >
      <p className="flex items-center gap-2 font-semibold">
        {complete ? (
          <CircleCheck className="size-5 text-success-strong" aria-hidden />
        ) : (
          <PenLine className="size-5 text-primary" aria-hidden />
        )}
        {complete ? "Tvoje karta je vyplněná" : "Doplň svoji kartu projektu"}
      </p>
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
      <p className="text-sm text-muted-foreground">
        {complete
          ? "Vrať se k ní, až se v projektu něco změní."
          : `Vyplněno ${progress.filled} z ${progress.total}. ${formatMissingParts(progress.missing)}`}
      </p>
    </a>
  )
}
