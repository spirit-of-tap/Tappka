"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Check, Plus, UserPlus } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog as ResponsiveDialog,
  DialogContent as ResponsiveDialogContent,
  DialogDescription as ResponsiveDialogDescription,
  DialogFooter as ResponsiveDialogFooter,
  DialogHeader as ResponsiveDialogHeader,
  DialogTitle as ResponsiveDialogTitle,
} from "@/components/ui/responsive-dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { PROJECT_LIMITS, PROJECT_MESSAGES, projectPath } from "@/lib/projects/constants"
import { formatMemberCount } from "@/lib/projects/format"
import { createProject, joinProject } from "@/lib/projects/mutations"
import { findProjectByName, findSimilarProjects } from "@/lib/projects/similarity"
import type { ProjectTeamRef } from "@/lib/projects/types"
import { projectNameSchema } from "@/lib/projects/validation"
import { createClient } from "@/lib/supabase/client"

import { ProjectMark } from "./project-mark"

export interface ProjectOption {
  id: string
  name: string
  logo: string | null
  teamName: string
  teamColor: string | null
  memberCount: number
  isMember: boolean
}

interface AddProjectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  profileId: string
  projects: ProjectOption[]
  teams: ProjectTeamRef[]
  /** Pre-selected accounting team: the person's own team. */
  defaultTeamId: string | null
}

/**
 * "Přidat projekt": typing the name first shows projects that look the same, so a person
 * joins the existing project instead of creating a duplicate; only then a new one is made.
 */
export function AddProjectDialog({ open, onOpenChange, profileId, projects, teams, defaultTeamId }: AddProjectDialogProps) {
  const router = useRouter()
  const [name, setName] = React.useState("")
  const [teamId, setTeamId] = React.useState(defaultTeamId ?? "")
  const [error, setError] = React.useState<string | null>(null)
  const [pendingId, setPendingId] = React.useState<string | null>(null)

  const deferredName = React.useDeferredValue(name)
  const similar = React.useMemo(() => findSimilarProjects(deferredName, projects), [deferredName, projects])
  const exact = name.trim() === "" ? undefined : findProjectByName(name, projects)
  const busy = pendingId !== null

  function reset() {
    setName("")
    setTeamId(defaultTeamId ?? "")
    setError(null)
    setPendingId(null)
  }

  function handleOpenChange(next: boolean) {
    if (!next) reset()
    onOpenChange(next)
  }

  async function join(project: ProjectOption) {
    if (project.isMember) {
      router.push(projectPath(project.id))
      handleOpenChange(false)
      return
    }
    setPendingId(project.id)
    try {
      await joinProject(createClient(), project.id, profileId)
      toast.success(`Jsi v projektu ${project.name}`)
      handleOpenChange(false)
      router.push(projectPath(project.id))
      router.refresh()
    } catch {
      toast.error(PROJECT_MESSAGES.generic)
      setPendingId(null)
    }
  }

  async function create(event: React.FormEvent) {
    event.preventDefault()
    const parsedName = projectNameSchema.safeParse(name)
    if (!parsedName.success) {
      setError(parsedName.error.issues[0]?.message ?? PROJECT_MESSAGES.nameRequired)
      return
    }
    if (exact) {
      setError(PROJECT_MESSAGES.nameTaken)
      return
    }
    if (teamId === "") {
      setError(PROJECT_MESSAGES.accountingTeamRequired)
      return
    }

    setError(null)
    setPendingId("new")
    try {
      const result = await createProject(createClient(), profileId, {
        name: parsedName.data,
        accounting_team_id: teamId,
      })
      if (!result.ok) {
        setError(PROJECT_MESSAGES.nameTaken)
        setPendingId(null)
        router.refresh()
        return
      }
      toast.success(`Projekt ${parsedName.data} je založený`)
      handleOpenChange(false)
      router.push(projectPath(result.projectId))
      router.refresh()
    } catch {
      toast.error(PROJECT_MESSAGES.generic)
      setPendingId(null)
    }
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={handleOpenChange}>
      <ResponsiveDialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Přidat projekt</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Napiš název. Když projekt už existuje, připoj se k němu, ať každý projekt existuje jen jednou.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <form id="add-project-form" onSubmit={(event) => void create(event)} noValidate className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="project-name">Název projektu</Label>
            <Input
              id="project-name"
              autoFocus
              autoComplete="off"
              value={name}
              maxLength={PROJECT_LIMITS.nameMax}
              placeholder="Např. Ilma Studio"
              aria-invalid={error !== null}
              aria-describedby={error ? "project-name-error" : undefined}
              onChange={(event) => {
                setName(event.target.value)
                setError(null)
              }}
            />
            {error && (
              <p id="project-name-error" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>

          {similar.length > 0 && (
            <section aria-labelledby="similar-projects-title" className="space-y-2">
              <h3 id="similar-projects-title" className="text-sm font-semibold">
                {exact ? "Tenhle projekt už existuje" : "Není to některý z těchhle?"}
              </h3>
              <ul className="divide-y overflow-hidden rounded-xl border bg-card">
                {similar.map((project) => (
                  <li key={project.id} className="flex items-center gap-3 px-3 py-2.5">
                    <ProjectMark name={project.name} logo={project.logo} teamColor={project.teamColor} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{project.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {project.teamName}, {formatMemberCount(project.memberCount)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant={project.isMember ? "ghost" : "outline"}
                      disabled={busy}
                      onClick={() => void join(project)}
                    >
                      {pendingId === project.id ? (
                        <Spinner className="size-4" />
                      ) : project.isMember ? (
                        <Check aria-hidden />
                      ) : (
                        <UserPlus aria-hidden />
                      )}
                      {project.isMember ? "Už v něm jsi" : "Připojit se"}
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {!exact && (
            <div className="space-y-2">
              <Label htmlFor="project-team">Účetně spadá pod tým</Label>
              <Select value={teamId} onValueChange={(value) => setTeamId(value)}>
                <SelectTrigger id="project-team" className="w-full">
                  <SelectValue placeholder="Vyber týmovou společnost" />
                </SelectTrigger>
                <SelectContent>
                  {teams.map((team) => (
                    <SelectItem key={team.id} value={team.id}>
                      {team.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Pod tuhle společnost se projekt fakturuje a účtuje. Lidé z jiných týmů se můžou připojit taky.
              </p>
            </div>
          )}
        </form>

        <ResponsiveDialogFooter>
          <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} disabled={busy}>
            Zrušit
          </Button>
          <Button type="submit" form="add-project-form" disabled={busy || exact !== undefined || name.trim() === ""}>
            {pendingId === "new" ? <Spinner className="size-4" /> : <Plus aria-hidden />}
            Založit projekt
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
