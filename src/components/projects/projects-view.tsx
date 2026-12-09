"use client"

import * as React from "react"
import { FolderKanban, Plus, Search } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { PageHeader } from "@/components/ui/page-header"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { MemberCardFields } from "@/lib/projects/card-progress"
import { normalizeProjectName } from "@/lib/projects/similarity"
import type { ProjectSummary, ProjectTeamRef } from "@/lib/projects/types"
import { pluralizeCz } from "@/lib/utils/pluralize-cz"

import { AddProjectDialog, type ProjectOption } from "./add-project-dialog"
import { MyProjectCard } from "./my-project-card"
import { ProjectCard } from "./project-card"

const ALL_TEAMS = "all"

export const PROJECTS_PAGE_DESCRIPTION = "Projekty, na kterých v Tiimi pracujete, a tvoje role v nich"

interface ProjectsViewProps {
  projects: ProjectSummary[]
  profileId: string
  /** The viewer's own card per project id (role, share, reflection). */
  myCards: Record<string, MemberCardFields>
  teams: ProjectTeamRef[]
  defaultTeamId: string | null
}

function matchesQuery(project: ProjectSummary, query: string): boolean {
  if (query === "") return true
  const haystack = normalizeProjectName(
    [project.name, project.accountingTeam.name, ...project.members.map((member) => member.profile.name)].join(" "),
  )
  return haystack.includes(query)
}

export function ProjectsView({ projects, profileId, myCards, teams, defaultTeamId }: ProjectsViewProps) {
  const [addOpen, setAddOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const [teamFilter, setTeamFilter] = React.useState(ALL_TEAMS)

  const mine = projects.filter((project) => myCards[project.id] !== undefined)
  const normalizedQuery = normalizeProjectName(query)
  const filtered = projects.filter(
    (project) =>
      (teamFilter === ALL_TEAMS || project.accounting_team_id === teamFilter) && matchesQuery(project, normalizedQuery),
  )
  const teamsWithProjects = teams.filter((team) => projects.some((project) => project.accounting_team_id === team.id))

  const options: ProjectOption[] = projects.map((project) => ({
    id: project.id,
    name: project.name,
    logo: project.logo,
    teamName: project.accountingTeam.name,
    teamColor: project.accountingTeam.color,
    memberCount: project.members.length,
    isMember: myCards[project.id] !== undefined,
  }))

  const addButton = (
    <Button onClick={() => setAddOpen(true)}>
      <Plus aria-hidden />
      Přidat projekt
    </Button>
  )

  return (
    <>
      <PageHeader
        title="Projekty"
        description={PROJECTS_PAGE_DESCRIPTION}
        count={{ value: projects.length, label: pluralizeCz(projects.length, ["projekt", "projekty", "projektů"]) }}
        action={addButton}
      />

      <section aria-labelledby="my-projects-title" className="space-y-3">
        <h2 id="my-projects-title" className="font-heading text-lg font-bold">
          Moje projekty
        </h2>
        {mine.length === 0 ? (
          <Empty className="rounded-2xl border border-dashed bg-card">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FolderKanban className="size-6" />
              </EmptyMedia>
              <EmptyTitle>Zatím nejsi v žádném projektu</EmptyTitle>
              <EmptyDescription>
                Připoj se k projektu, na kterém pracuješ, nebo založ nový. Pak si v něm vyplníš svoji roli a reflexi.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>{addButton}</EmptyContent>
          </Empty>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {mine.map((project) => (
              <MyProjectCard key={project.id} project={project} profileId={profileId} card={myCards[project.id]} />
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="all-projects-title" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="all-projects-title" className="font-heading text-lg font-bold">
            Všechny projekty
          </h2>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <div className="relative sm:w-64">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Hledat projekt nebo člověka"
                aria-label="Hledat projekt nebo člověka"
                className="pl-9"
              />
            </div>
            {teamsWithProjects.length > 1 && (
              <Select value={teamFilter} onValueChange={setTeamFilter}>
                <SelectTrigger className="sm:w-48" aria-label="Filtrovat podle týmu">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_TEAMS}>Všechny týmy</SelectItem>
                  {teamsWithProjects.map((team) => (
                    <SelectItem key={team.id} value={team.id}>
                      {team.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>{projects.length === 0 ? "Zatím tu není žádný projekt" : "Nic takového tu není"}</EmptyTitle>
              <EmptyDescription>
                {projects.length === 0
                  ? "Založ první projekt a ostatní se k němu můžou připojit."
                  : "Zkus jiný název nebo zruš filtr týmu. Když projekt chybí, přidej ho."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((project) => (
              <li key={project.id}>
                <ProjectCard project={project} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <AddProjectDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        profileId={profileId}
        projects={options}
        teams={teams}
        defaultTeamId={defaultTeamId}
      />
    </>
  )
}
