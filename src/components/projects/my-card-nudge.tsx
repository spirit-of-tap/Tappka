import { CircleCheck, Flag, PenLine, Target } from "lucide-react"

import {
  formatMissingParts,
  isPremotorolaDone,
  memberCardProgress,
  type MemberCardFields,
} from "@/lib/projects/card-progress"
import { POSTMOTOROLA_STALE_DAYS } from "@/lib/projects/constants"

export const MY_CARD_ANCHOR = "moje-karta"

const MS_PER_DAY = 86_400_000

interface MyCardNudgeProps {
  card: MemberCardFields
  /** Date of the newest Postmotorola (`YYYY-MM-DD`), or `null` when none. */
  lastPostmotorolaOn: string | null
  today?: Date
}

interface Nudge {
  icon: typeof PenLine
  title: string
  text: string
  done: boolean
}

/** The one next step in the learning cycle: Premotorola, then the card, then regular Postmotorolas. */
export function nextLearningStep(card: MemberCardFields, lastPostmotorolaOn: string | null, today: Date): Nudge {
  const progress = memberCardProgress(card)
  if (!isPremotorolaDone(card.premotorola)) {
    return {
      icon: Target,
      title: "Začni Premotorolou",
      text: "Co se chceš v projektu naučit a jak poznáš, že se to povedlo.",
      done: false,
    }
  }
  if (progress.missing.length > 0) {
    return {
      icon: PenLine,
      title: "Doplň svoji kartu projektu",
      text: `Vyplněno ${progress.filled} z ${progress.total}. ${formatMissingParts(progress.missing)}`,
      done: false,
    }
  }
  const daysSince =
    lastPostmotorolaOn === null
      ? null
      : Math.floor((today.getTime() - Date.parse(`${lastPostmotorolaOn}T00:00:00Z`)) / MS_PER_DAY)
  if (daysSince === null || daysSince > POSTMOTOROLA_STALE_DAYS) {
    return {
      icon: Flag,
      title: daysSince === null ? "Napiš první Postmotorolu" : "Je čas na Postmotorolu",
      text:
        daysSince === null
          ? "Po nejbližším milníku: co šlo dobře, co špatně a co příště jinak."
          : `Poslední reflexe je ${daysSince} dní stará. Co se od té doby v projektu stalo?`,
      done: false,
    }
  }
  return {
    icon: CircleCheck,
    title: "Karta i reflexe jsou aktuální",
    text: "Po dalším milníku přidej Postmotorolu.",
    done: true,
  }
}

/** Side reminder for members: the next step of their learning cycle, with a jump to their card. */
export function MyCardNudge({ card, lastPostmotorolaOn, today = new Date() }: MyCardNudgeProps) {
  const progress = memberCardProgress(card)
  const nudge = nextLearningStep(card, lastPostmotorolaOn, today)
  const Icon = nudge.icon

  return (
    <a
      href={`#${MY_CARD_ANCHOR}`}
      className="focus-ring group block space-y-3 rounded-2xl border bg-card p-4 transition-colors hover:bg-accent"
    >
      <p className="flex items-center gap-2 font-semibold">
        <Icon className={nudge.done ? "size-5 text-success-strong" : "size-5 text-primary"} aria-hidden />
        {nudge.title}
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
          className={progress.missing.length === 0 ? "h-full rounded-full bg-success" : "h-full rounded-full bg-primary"}
          style={{ width: `${Math.round((progress.filled / progress.total) * 100)}%` }}
        />
      </div>
      <p className="text-sm text-muted-foreground">{nudge.text}</p>
    </a>
  )
}
