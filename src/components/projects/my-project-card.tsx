import Link from "next/link"
import { CircleCheck, PenLine } from "lucide-react"

import { memberCardProgress, type MemberCardFields } from "@/lib/projects/card-progress"
import { projectPath } from "@/lib/projects/constants"
import { formatTrackedHours } from "@/lib/projects/format"
import type { ProjectSummary } from "@/lib/projects/types"

import { ProjectMark } from "./project-mark"

interface MyProjectCardProps {
  project: ProjectSummary
  profileId: string
  card: MemberCardFields | undefined
}

/**
 * One of the viewer's projects: their role, their hours and how far their project card is
 * filled in — the reason to come back and reflect.
 */
export function MyProjectCard({ project, profileId, card }: MyProjectCardProps) {
  const me = project.members.find((member) => member.profile.id === profileId)
  const progress = card ? memberCardProgress(card) : null
  const complete = progress !== null && progress.missing.length === 0
  const percent = progress ? Math.round((progress.filled / progress.total) * 100) : 0

  return (
    <Link
      href={projectPath(project.id)}
      className="focus-ring group flex items-center gap-4 rounded-2xl border bg-card p-4 transition-colors hover:bg-accent"
    >
      <ProjectMark name={project.name} logo={project.logo} teamColor={project.accountingTeam.color} size="md" />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-heading font-bold leading-snug break-words group-hover:text-primary">{project.name}</p>
        <p className="truncate text-sm text-muted-foreground">
          {me?.role ?? "Role zatím nevyplněná"}
          {me && me.trackedMs > 0 && <> ({formatTrackedHours(me.trackedMs)})</>}
        </p>
        {progress && (
          <div className="flex items-center gap-2 pt-1">
            <div
              className="h-1.5 w-24 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-label="Vyplnění karty projektu"
              aria-valuemin={0}
              aria-valuemax={progress.total}
              aria-valuenow={progress.filled}
            >
              <div
                className={complete ? "h-full rounded-full bg-success" : "h-full rounded-full bg-primary"}
                style={{ width: `${percent}%` }}
              />
            </div>
            <span className="text-xs text-muted-foreground">
              Karta {progress.filled}/{progress.total}
            </span>
          </div>
        )}
      </div>
      {complete ? (
        <CircleCheck className="size-5 shrink-0 text-success-strong" aria-label="Karta vyplněná" />
      ) : (
        <span className="hidden shrink-0 items-center gap-1.5 text-sm font-medium text-primary sm:flex">
          <PenLine className="size-4" aria-hidden />
          Doplnit kartu
        </span>
      )}
    </Link>
  )
}
