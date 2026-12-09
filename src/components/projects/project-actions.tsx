"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { LogOut, Pencil, UserPlus } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/responsive-alert-dialog"
import { Spinner } from "@/components/ui/spinner"
import { PROJECT_MESSAGES } from "@/lib/projects/constants"
import { joinProject, leaveProject } from "@/lib/projects/mutations"
import type { Project, ProjectTeamRef } from "@/lib/projects/types"
import { createClient } from "@/lib/supabase/client"

import { ProjectFormDialog } from "./project-form-dialog"

interface ProjectActionsProps {
  project: Project
  teams: ProjectTeamRef[]
  profileId: string
  isMember: boolean
  /** Members, coaches and admins (the `projects` update policy). */
  canEdit: boolean
}

export function ProjectActions({ project, teams, profileId, isMember, canEdit }: ProjectActionsProps) {
  const router = useRouter()
  const [editOpen, setEditOpen] = React.useState(false)
  const [pending, setPending] = React.useState<"join" | "leave" | null>(null)

  async function join() {
    setPending("join")
    try {
      await joinProject(createClient(), project.id, profileId)
      toast.success(`Jsi v projektu ${project.name}. Vyplň si svoji kartu.`)
      router.refresh()
    } catch {
      toast.error(PROJECT_MESSAGES.generic)
    } finally {
      setPending(null)
    }
  }

  async function leave() {
    setPending("leave")
    try {
      await leaveProject(createClient(), project.id, profileId)
      toast.success(`Už nejsi v projektu ${project.name}`)
      router.refresh()
    } catch {
      toast.error(PROJECT_MESSAGES.generic)
    } finally {
      setPending(null)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {!isMember && (
        <Button onClick={() => void join()} disabled={pending !== null}>
          {pending === "join" ? <Spinner className="size-4" /> : <UserPlus aria-hidden />}
          Připojit se k projektu
        </Button>
      )}
      {canEdit && (
        <Button variant="outline" onClick={() => setEditOpen(true)}>
          <Pencil aria-hidden />
          Upravit projekt
        </Button>
      )}
      {isMember && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" disabled={pending !== null}>
              {pending === "leave" ? <Spinner className="size-4" /> : <LogOut aria-hidden />}
              Odejít z projektu
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Odejít z projektu {project.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                Smaže se tvoje karta v projektu včetně reflexe a podílu. Záznamy v Čase zůstanou, ale projekt ti Čas
                přestane nabízet.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Zůstat</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={() => void leave()}>
                Odejít z projektu
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {canEdit && (
        <ProjectFormDialog
          open={editOpen}
          onOpenChange={setEditOpen}
          project={project}
          teams={teams}
          profileId={profileId}
        />
      )}
    </div>
  )
}
