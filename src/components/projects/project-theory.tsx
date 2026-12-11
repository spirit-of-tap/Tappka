import Link from "next/link"

import { StorageAvatar } from "@/components/storage/storage-avatar"
import type { ProjectTheory } from "@/lib/projects/types"

import { EssayCover } from "./atp-dialogs"

interface ProjectTheorySectionProps {
  theory: ProjectTheory[]
}

/** Public ATP: which books and essays the people in the project turned into practice here. */
export function ProjectTheorySection({ theory }: ProjectTheorySectionProps) {
  if (theory.length === 0) return null

  return (
    <section aria-labelledby="theory-title" className="space-y-3">
      <div className="space-y-1">
        <h2 id="theory-title" className="font-heading text-lg font-bold">
          Teorie v praxi
        </h2>
        <p className="text-sm text-muted-foreground">Eseje, jejichž teorii lidé z projektu převedli do praxe</p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {theory.map(({ essay, profile }) => (
          <li key={`${profile.id}-${essay.id}`}>
            <Link
              href={`/cteni/eseje/${essay.id}`}
              className="focus-ring group flex h-full items-start gap-3 rounded-2xl border bg-card p-3 transition-colors hover:bg-accent"
            >
              <EssayCover essay={essay} className="h-16 w-11" />
              <span className="min-w-0 flex-1 space-y-1">
                <span className="line-clamp-2 block text-sm font-semibold group-hover:text-primary">{essay.title}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {essay.bookTitle ?? essay.sourceTitle ?? "Nad rámec četby"}
                </span>
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <StorageAvatar storageKey={profile.picture} name={profile.name} size="sm" className="size-5" />
                  {profile.name}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
