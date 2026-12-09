import Image from "next/image"
import Link from "next/link"
import { Clock, Coins, Users } from "lucide-react"

import { StorageAvatar } from "@/components/storage/storage-avatar"
import { projectPath } from "@/lib/projects/constants"
import { getPublicStorageUrl } from "@/lib/storage/public-url"
import { formatCzk, formatMemberCount, formatProjectPeriod, formatTrackedHours, isProjectRunning } from "@/lib/projects/format"
import type { ProjectSummary } from "@/lib/projects/types"
import { cn } from "@/lib/utils"

import { ProjectMark } from "./project-mark"

const MAX_AVATARS = 4

interface ProjectCardProps {
  project: ProjectSummary
  className?: string
}

/** A project in the registry grid: its mark leads, the numbers sit quietly underneath. */
export function ProjectCard({ project, className }: ProjectCardProps) {
  const period = formatProjectPeriod(project.started_on, project.ended_on)
  const running = isProjectRunning(project.ended_on)
  const shownMembers = project.members.slice(0, MAX_AVATARS)
  const cover = project.images[0]

  return (
    <Link
      href={projectPath(project.id)}
      className={cn(
        "focus-ring group flex h-full flex-col gap-4 overflow-hidden rounded-2xl border bg-card p-4 transition-[transform,box-shadow] ease-smooth motion-safe:hover:-translate-y-0.5 hover:shadow-md",
        className,
      )}
    >
      {cover && (
        <div className="relative -mx-4 -mt-4 aspect-[16/9] overflow-hidden rounded-t-2xl bg-muted">
          <Image
            src={getPublicStorageUrl("images", cover.storage_key)}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 380px"
            className="object-cover"
          />
        </div>
      )}
      <div className={cn("flex items-start gap-3", cover && "-mt-10")}>
        <ProjectMark
          name={project.name}
          logo={project.logo}
          teamColor={project.accountingTeam.color}
          size="lg"
          className={cover ? "ring-4 ring-card" : undefined}
        />
        <div className={cn("min-w-0 flex-1 pt-1", cover && "pt-11")}>
          <h3 className="font-heading text-base font-bold leading-snug break-words group-hover:text-primary">
            {project.name}
          </h3>
          <p className="mt-1 flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
            <span
              aria-hidden
              className="size-2 shrink-0 rounded-full bg-muted-foreground"
              style={project.accountingTeam.color ? { backgroundColor: project.accountingTeam.color } : undefined}
            />
            <span className="truncate">{project.accountingTeam.name}</span>
          </p>
          {period && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              {period}
              {!running && <span className="sr-only"> (ukončený)</span>}
            </p>
          )}
        </div>
      </div>

      {project.description && (
        <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{project.description}</p>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        {shownMembers.length > 0 && (
          <span className="flex items-center" aria-hidden>
            {shownMembers.map((member) => (
              <StorageAvatar
                key={member.profile.id}
                storageKey={member.profile.picture}
                name={member.profile.name}
                size="sm"
                className="-ml-1.5 ring-2 ring-card first:ml-0"
              />
            ))}
          </span>
        )}
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <Users className="size-4" aria-hidden />
          {formatMemberCount(project.members.length)}
        </span>
        {project.trackedMs > 0 && (
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Clock className="size-4" aria-hidden />
            {formatTrackedHours(project.trackedMs)}
          </span>
        )}
        {project.revenue_czk !== null && project.revenue_czk > 0 && (
          <span className="flex items-center gap-1.5 font-medium text-foreground">
            <Coins className="size-4 text-muted-foreground" aria-hidden />
            {formatCzk(project.revenue_czk)}
          </span>
        )}
      </div>
    </Link>
  )
}
