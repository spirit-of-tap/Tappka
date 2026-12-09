import Link from "next/link"
import { CalendarRange } from "lucide-react"

import { formatCzk, formatMemberCount, formatProjectPeriod, formatTrackedHours, isProjectRunning } from "@/lib/projects/format"
import type { ProjectDetail } from "@/lib/projects/types"
import { cn } from "@/lib/utils"

import { ProjectLinks } from "./project-links"
import { ProjectMark } from "./project-mark"

interface ProjectSectionProps {
  project: ProjectDetail
  className?: string
}

/** "Běží od května 2025", "Běží, září 2025 – červen 2026" or just "Běží". */
function runningLabel(period: string | null): string {
  if (period === null) return "Běží"
  return period.startsWith("od ") ? `Běží ${period}` : `Běží, ${period}`
}

/** Title block on the page background: the project's mark, name, team and period. */
export function ProjectHeader({ project, className }: ProjectSectionProps) {
  const period = formatProjectPeriod(project.started_on, project.ended_on)
  const running = isProjectRunning(project.ended_on)

  return (
    <header className={cn("flex items-center gap-4 sm:gap-5", className)}>
      <ProjectMark name={project.name} logo={project.logo} teamColor={project.accountingTeam.color} size="xl" />
      <div className="min-w-0 space-y-2">
        <h1 className="font-heading text-3xl font-bold tracking-tight break-words sm:text-4xl">{project.name}</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Link
            href={`/komunita/tymy/${project.accountingTeam.id}`}
            className="focus-ring inline-flex min-h-8 items-center gap-2 rounded-full border bg-card px-3 font-medium hover:bg-accent"
          >
            <span
              aria-hidden
              className="size-2.5 shrink-0 rounded-full bg-muted-foreground"
              style={project.accountingTeam.color ? { backgroundColor: project.accountingTeam.color } : undefined}
            />
            {project.accountingTeam.name}
            <span className="sr-only">, tým, pod kterým projekt účetně spadá</span>
          </Link>
          <span
            className={cn(
              "inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 font-medium",
              running ? "bg-success/15 text-success-strong" : "bg-muted text-muted-foreground",
            )}
          >
            <CalendarRange className="size-4" aria-hidden />
            {running ? runningLabel(period) : (period ?? "Ukončený")}
          </span>
        </div>
      </div>
    </header>
  )
}

/** About the project: what it is, and where to find it online. */
export function ProjectAbout({ project, className }: ProjectSectionProps) {
  const hasLinks = [project.website_url, project.instagram_url, project.facebook_url, project.linkedin_url, project.tiktok_url].some(
    Boolean,
  )
  if (!project.description && !hasLinks) return null

  return (
    <section aria-labelledby="about-title" className={cn("space-y-3", className)}>
      <h2 id="about-title" className="font-heading text-lg font-bold">
        O projektu
      </h2>
      {project.description && (
        <p className="max-w-prose text-base leading-relaxed whitespace-pre-line">{project.description}</p>
      )}
      <ProjectLinks project={project} />
    </section>
  )
}

/** The page's one dark panel: the numbers of the project and where it is booked. */
export function ProjectFacts({ project, className }: ProjectSectionProps) {
  const facts = [
    { label: "Celkový výnos", value: project.revenue_czk === null ? "Nevyplněno" : formatCzk(project.revenue_czk) },
    {
      label: "Odpracováno v Čase",
      value: formatTrackedHours(project.trackedMs),
    },
    { label: "V projektu", value: formatMemberCount(project.members.length) },
  ]

  return (
    <section aria-label="Projekt v číslech" className={cn("rounded-3xl bg-hero p-5 text-hero-foreground sm:p-6", className)}>
      <dl className="space-y-4">
        {facts.map((fact) => (
          <div key={fact.label} className="flex flex-col-reverse gap-0.5">
            <dt className="text-sm text-hero-muted">{fact.label}</dt>
            <dd className="font-heading text-2xl font-extrabold tabular-nums">{fact.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 border-t border-hero-foreground/15 pt-4 text-sm text-hero-muted">
        Fakturuje a účtuje se pod týmem{" "}
        <Link
          href={`/komunita/tymy/${project.accountingTeam.id}`}
          className="focus-ring-hero rounded-sm font-semibold text-hero-foreground underline-offset-4 hover:underline"
        >
          {project.accountingTeam.name}
        </Link>
        {project.accountingTeam.ico && <> (IČO {project.accountingTeam.ico})</>}
      </p>
    </section>
  )
}
