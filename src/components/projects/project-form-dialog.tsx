"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { PictureUpload } from "@/components/storage/picture-upload"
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
import { Textarea } from "@/components/ui/textarea"
import { PROJECT_LIMITS, PROJECT_LINK_FIELDS, PROJECT_MESSAGES } from "@/lib/projects/constants"
import { updateProject } from "@/lib/projects/mutations"
import type { Project, ProjectTeamRef } from "@/lib/projects/types"
import { fieldErrors, projectFormSchema, type ProjectFormInput } from "@/lib/projects/validation"
import { createClient } from "@/lib/supabase/client"

import { ProjectMark } from "./project-mark"

interface ProjectFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  project: Project
  teams: ProjectTeamRef[]
  profileId: string
}

function initialValues(project: Project): ProjectFormInput {
  return {
    name: project.name,
    description: project.description ?? "",
    accounting_team_id: project.accounting_team_id,
    started_on: project.started_on ?? "",
    ended_on: project.ended_on ?? "",
    revenue_czk: project.revenue_czk === null ? "" : String(project.revenue_czk),
    website_url: project.website_url ?? "",
    instagram_url: project.instagram_url ?? "",
    facebook_url: project.facebook_url ?? "",
    linkedin_url: project.linkedin_url ?? "",
    tiktok_url: project.tiktok_url ?? "",
  }
}

function FieldError({ id, message }: { id: string; message: string | undefined }) {
  if (!message) return null
  return (
    <p id={id} className="text-sm text-destructive">
      {message}
    </p>
  )
}

/** Shared project details: anyone in the project (and coaches) keeps them up to date. */
export function ProjectFormDialog({ open, onOpenChange, project, teams, profileId }: ProjectFormDialogProps) {
  const router = useRouter()
  const [values, setValues] = React.useState<ProjectFormInput>(() => initialValues(project))
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [saving, setSaving] = React.useState(false)
  const teamColor = teams.find((team) => team.id === values.accounting_team_id)?.color ?? null

  React.useEffect(() => {
    if (open) {
      setValues(initialValues(project))
      setErrors({})
    }
  }, [open, project])

  function set<K extends keyof ProjectFormInput>(key: K, value: ProjectFormInput[K]) {
    setValues((current) => ({ ...current, [key]: value }))
    setErrors((current) => {
      if (!(key in current)) return current
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  function describedBy(key: string): string | undefined {
    return errors[key] ? `project-${key}-error` : undefined
  }

  async function save(event: React.FormEvent) {
    event.preventDefault()
    const parsed = projectFormSchema.safeParse(values)
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error))
      return
    }

    setSaving(true)
    try {
      const result = await updateProject(createClient(), project.id, profileId, parsed.data)
      if (!result.ok) {
        setErrors({ name: PROJECT_MESSAGES.nameTaken })
        return
      }
      toast.success("Projekt uložený")
      onOpenChange(false)
      router.refresh()
    } catch {
      toast.error(PROJECT_MESSAGES.generic)
    } finally {
      setSaving(false)
    }
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Upravit projekt</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Údaje projektu vidí celá komunita a upravit je může kdokoli z projektu.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <form id="project-form" onSubmit={(event) => void save(event)} noValidate className="space-y-6">
          <section aria-labelledby="project-identity" className="space-y-4">
            <h3 id="project-identity" className="text-sm font-semibold">
              Logo a představení
            </h3>
            <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
              <ProjectMark name={values.name || project.name} logo={project.logo} teamColor={teamColor} size="lg" />
              <PictureUpload
                context="project"
                entityId={project.id}
                currentPictureKey={project.logo}
                cropShape="rect"
                onUploadComplete={() => router.refresh()}
                onDelete={() => router.refresh()}
                className="flex-1"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="project-form-name">Název projektu</Label>
              <Input
                id="project-form-name"
                value={values.name}
                maxLength={PROJECT_LIMITS.nameMax}
                onChange={(event) => set("name", event.target.value)}
                aria-invalid={errors.name !== undefined}
                aria-describedby={describedBy("name")}
              />
              <FieldError id="project-name-error" message={errors.name} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="project-form-description">Představení projektu</Label>
              <Textarea
                id="project-form-description"
                rows={4}
                value={values.description}
                maxLength={PROJECT_LIMITS.descriptionMax}
                placeholder="Co projekt dělá, pro koho a proč"
                onChange={(event) => set("description", event.target.value)}
                aria-invalid={errors.description !== undefined}
                aria-describedby={describedBy("description")}
              />
              <FieldError id="project-description-error" message={errors.description} />
            </div>
          </section>

          <section aria-labelledby="project-business" className="space-y-4">
            <h3 id="project-business" className="text-sm font-semibold">
              Účetnictví a trvání
            </h3>
            <div className="space-y-2">
              <Label htmlFor="project-form-team">Účetně spadá pod tým</Label>
              <Select value={values.accounting_team_id} onValueChange={(value) => set("accounting_team_id", value)}>
                <SelectTrigger
                  id="project-form-team"
                  className="w-full"
                  aria-invalid={errors.accounting_team_id !== undefined}
                  aria-describedby={describedBy("accounting_team_id")}
                >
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
              <FieldError id="project-accounting_team_id-error" message={errors.accounting_team_id} />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="project-form-start">Začátek</Label>
                <Input
                  id="project-form-start"
                  type="date"
                  value={values.started_on}
                  onChange={(event) => set("started_on", event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="project-form-end">Konec</Label>
                <Input
                  id="project-form-end"
                  type="date"
                  value={values.ended_on}
                  onChange={(event) => set("ended_on", event.target.value)}
                  aria-invalid={errors.ended_on !== undefined}
                  aria-describedby={describedBy("ended_on") ?? "project-end-hint"}
                />
                <p id="project-end-hint" className="text-xs text-muted-foreground">
                  Nech prázdné, dokud projekt běží
                </p>
                <FieldError id="project-ended_on-error" message={errors.ended_on} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="project-form-revenue">Celkový výnos (Kč)</Label>
                <Input
                  id="project-form-revenue"
                  inputMode="numeric"
                  value={values.revenue_czk}
                  placeholder="0"
                  onChange={(event) => set("revenue_czk", event.target.value)}
                  aria-invalid={errors.revenue_czk !== undefined}
                  aria-describedby={describedBy("revenue_czk")}
                />
                <FieldError id="project-revenue_czk-error" message={errors.revenue_czk} />
              </div>
            </div>
          </section>

          <section aria-labelledby="project-links" className="space-y-4">
            <h3 id="project-links" className="text-sm font-semibold">
              Web a sociální sítě
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              {PROJECT_LINK_FIELDS.map((field) => (
                <div key={field.key} className="space-y-2">
                  <Label htmlFor={`project-form-${field.key}`}>{field.label}</Label>
                  <Input
                    id={`project-form-${field.key}`}
                    type="url"
                    inputMode="url"
                    value={values[field.key]}
                    maxLength={PROJECT_LIMITS.urlMax}
                    placeholder={field.placeholder}
                    onChange={(event) => set(field.key, event.target.value)}
                    aria-invalid={errors[field.key] !== undefined}
                    aria-describedby={describedBy(field.key)}
                  />
                  <FieldError id={`project-${field.key}-error`} message={errors[field.key]} />
                </div>
              ))}
            </div>
          </section>
        </form>

        <ResponsiveDialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Zrušit
          </Button>
          <Button type="submit" form="project-form" disabled={saving}>
            {saving && <Spinner className="size-4" />}
            Uložit projekt
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
