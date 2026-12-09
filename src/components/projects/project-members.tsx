import Link from "next/link"
import { Clock } from "lucide-react"

import { StorageAvatar } from "@/components/storage/storage-avatar"
import { formatCzk, formatMemberCount, formatSharePercent, formatTrackedHours } from "@/lib/projects/format"
import type { ProjectDetail } from "@/lib/projects/types"

interface ProjectMembersProps {
  project: ProjectDetail
  /** Shares are shown only when the viewer may see them (members, coaches, admins). */
  showShares: boolean
}

/** The people behind the project: each with their role, what they do and their tracked hours. */
export function ProjectMembers({ project, showShares }: ProjectMembersProps) {
  const anyHours = project.trackedMs > 0

  return (
    <section aria-labelledby="members-title" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id="members-title" className="font-heading text-lg font-bold">
          Kdo v projektu je
          <span className="ml-2 text-sm font-normal text-muted-foreground">{formatMemberCount(project.members.length)}</span>
        </h2>
        {showShares && <p className="text-xs text-muted-foreground">Podíly vidí jen lidé z projektu a kouči</p>}
      </div>

      {project.members.length === 0 ? (
        <p className="rounded-2xl border bg-card px-4 py-6 text-center text-sm text-muted-foreground">
          V projektu zatím nikdo není.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {project.members.map((member) => {
            const share = showShares ? project.shares[member.profile.id] : undefined
            const shareText = [
              share?.share_percent != null ? formatSharePercent(share.share_percent) : null,
              share?.share_czk != null ? formatCzk(share.share_czk) : null,
            ]
              .filter((part): part is string => part !== null)
              .join(", ")
            const hoursPercent = anyHours ? Math.round((member.trackedMs / project.trackedMs) * 100) : 0

            return (
              <li key={member.profile.id} className="flex h-full flex-col gap-3 rounded-2xl border bg-card p-4">
                <div className="flex items-center gap-3">
                  <StorageAvatar storageKey={member.profile.picture} name={member.profile.name} size="lg" />
                  <div className="min-w-0">
                    <Link
                      href={`/komunita/profil/${member.profile.id}`}
                      className="focus-ring block truncate rounded-sm font-semibold hover:text-primary hover:underline"
                    >
                      {member.profile.name}
                    </Link>
                    <p className="truncate text-sm">
                      {member.role ?? <span className="text-muted-foreground">Role zatím nevyplněná</span>}
                    </p>
                    {member.profile.team && (
                      <p className="truncate text-xs text-muted-foreground">{member.profile.team.name}</p>
                    )}
                  </div>
                </div>

                {member.roleDescription && (
                  <p className="line-clamp-4 text-sm leading-relaxed text-muted-foreground">{member.roleDescription}</p>
                )}

                {(anyHours || shareText !== "") && (
                  <div className="mt-auto space-y-2 border-t pt-3 text-sm">
                    {anyHours && (
                      <div className="space-y-1.5">
                        <p className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-muted-foreground">
                            <Clock className="size-4" aria-hidden />
                            Odpracováno
                          </span>
                          <span className="font-semibold tabular-nums">
                            {formatTrackedHours(member.trackedMs)}
                            <span className="ml-1 font-normal text-muted-foreground">({hoursPercent} %)</span>
                          </span>
                        </p>
                        <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                          <div
                            className="h-full rounded-full bg-chart-3"
                            style={{ width: `${Math.max(hoursPercent, member.trackedMs > 0 ? 2 : 0)}%` }}
                          />
                        </div>
                      </div>
                    )}
                    {shareText !== "" && (
                      <p className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Podíl na výnosu</span>
                        <span className="font-semibold tabular-nums">{shareText}</span>
                      </p>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
