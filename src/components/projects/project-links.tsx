import { Facebook, Globe, Instagram, Linkedin, Music2, type LucideIcon } from "lucide-react"

import { PROJECT_LINK_FIELDS, type ProjectLinkKey } from "@/lib/projects/constants"
import { displayUrl } from "@/lib/projects/format"
import type { Project } from "@/lib/projects/types"
import { cn } from "@/lib/utils"

const LINK_ICONS: Record<ProjectLinkKey, LucideIcon> = {
  website_url: Globe,
  instagram_url: Instagram,
  facebook_url: Facebook,
  linkedin_url: Linkedin,
  tiktok_url: Music2,
}

interface ProjectLinksProps {
  project: Pick<Project, ProjectLinkKey>
  /** `hero` for the dark project header (hero text tokens + hero focus ring). */
  tone?: "default" | "hero"
  className?: string
}

/** Web first (with its address), then social profiles as labelled pills. */
export function ProjectLinks({ project, tone = "default", className }: ProjectLinksProps) {
  const links = PROJECT_LINK_FIELDS.flatMap((field) => {
    const url = project[field.key]
    return url ? [{ ...field, url }] : []
  })
  if (links.length === 0) return null

  return (
    <ul className={cn("flex flex-wrap gap-2", className)} aria-label="Odkazy projektu">
      {links.map(({ key, label, url }) => {
        const Icon = LINK_ICONS[key]
        return (
          <li key={key}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "inline-flex min-h-9 items-center gap-2 rounded-full border px-3 text-sm font-medium transition-colors",
                tone === "hero"
                  ? "focus-ring-hero border-hero-foreground/20 text-hero-foreground hover:bg-hero-foreground/10"
                  : "focus-ring bg-card text-foreground hover:bg-accent",
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden />
              <span className="max-w-48 truncate">{key === "website_url" ? displayUrl(url) : label}</span>
              <span className="sr-only">(otevře se v novém okně)</span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}
