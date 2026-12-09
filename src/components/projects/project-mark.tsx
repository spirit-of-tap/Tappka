import type { CSSProperties } from "react"

import { StorageImage } from "@/components/storage/storage-image"
import { projectInitials } from "@/lib/projects/format"
import { cn } from "@/lib/utils"

const SIZE_CLASSES = {
  sm: "size-10 rounded-lg text-sm",
  md: "size-14 rounded-xl text-lg",
  lg: "size-20 rounded-2xl text-2xl",
  xl: "size-24 sm:size-28 rounded-2xl text-3xl sm:text-4xl",
} as const

const IMAGE_PX = { sm: 40, md: 56, lg: 80, xl: 112 } as const

interface ProjectMarkProps {
  name: string
  logo: string | null
  /** Accounting team colour (data): tints the placeholder, never the text. */
  teamColor?: string | null
  size?: keyof typeof SIZE_CLASSES
  className?: string
}

/**
 * The project's face: its logo on white, or its initials on a tint of the accounting
 * team's colour. Decorative — the project name is always written next to it.
 */
export function ProjectMark({ name, logo, teamColor, size = "md", className }: ProjectMarkProps) {
  const style = teamColor ? ({ "--team-color": teamColor } as CSSProperties) : undefined

  return (
    <span
      aria-hidden
      style={style}
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden border font-heading font-extrabold tracking-tight",
        logo
          ? "bg-white"
          : teamColor
            ? "border-[color-mix(in_oklch,var(--team-color)_35%,transparent)] bg-[color-mix(in_oklch,var(--team-color)_18%,var(--card))] text-foreground"
            : "bg-muted text-foreground",
        SIZE_CLASSES[size],
        className,
      )}
    >
      {logo ? (
        <StorageImage
          storageKey={logo}
          bucket="avatars"
          alt=""
          width={IMAGE_PX[size]}
          height={IMAGE_PX[size]}
          className="size-full object-contain p-[12%]"
        />
      ) : (
        projectInitials(name)
      )}
    </span>
  )
}
