import Link from "next/link"
import { FolderKanban } from "lucide-react"

import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { projectPath } from "@/lib/projects/constants"
import { formatProjectPeriod, formatTrackedHours } from "@/lib/projects/format"
import type { ProfileProject } from "@/lib/projects/types"

import { ProjectMark } from "./project-mark"

interface ProfileProjectsProps {
  projects: ProfileProject[]
  isOwnProfile: boolean
}

/** Projects on a Komunita profile: the person's role in each, as a small portfolio. */
export function ProfileProjects({ projects, isOwnProfile }: ProfileProjectsProps) {
  if (projects.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FolderKanban className="size-6" />
          </EmptyMedia>
          <EmptyTitle>Zatím žádné projekty</EmptyTitle>
          <EmptyDescription>
            {isOwnProfile ? (
              <>
                Připoj se k projektu v <Link href="/projekty">Projektech</Link> a ukáže se tady.
              </>
            ) : (
              "Projekty se tu ukážou, jakmile se k nějakému připojí."
            )}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {projects.map(({ project, member }) => {
        const period = formatProjectPeriod(project.started_on, project.ended_on)
        return (
          <li key={project.id}>
            <Link
              href={projectPath(project.id)}
              className="focus-ring group flex h-full items-start gap-3 rounded-2xl border bg-card p-4 transition-colors hover:bg-accent"
            >
              <ProjectMark name={project.name} logo={project.logo} teamColor={project.accountingTeam.color} size="md" />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-heading font-bold leading-snug break-words group-hover:text-primary">{project.name}</p>
                <p className="text-sm">{member.role ?? <span className="text-muted-foreground">Role zatím nevyplněná</span>}</p>
                <p className="text-xs text-muted-foreground">
                  {[project.accountingTeam.name, period, member.trackedMs > 0 ? formatTrackedHours(member.trackedMs) : null]
                    .filter(Boolean)
                    .join(", ")}
                </p>
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
