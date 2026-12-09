import { redirect } from "next/navigation"

import { PROJECTS_PAGE_DESCRIPTION, ProjectsView } from "@/components/projects/projects-view"
import { PageShell } from "@/components/ui/page-shell"
import { getSessionProfile } from "@/lib/auth/session"
import { listAccountingTeams, listMyCards, listProjects } from "@/lib/projects/queries"
import { createClient } from "@/lib/supabase/server"

export const metadata = {
  title: "Projekty",
  description: PROJECTS_PAGE_DESCRIPTION,
}

export default async function ProjectsPage() {
  const profile = await getSessionProfile()
  if (!profile) redirect("/auth/login")

  const supabase = await createClient()
  const [projects, myCards, teams] = await Promise.all([
    listProjects(supabase),
    listMyCards(supabase, profile.id),
    listAccountingTeams(supabase),
  ])

  return (
    <PageShell size="full" className="max-w-6xl">
      <ProjectsView
        projects={projects}
        profileId={profile.id}
        myCards={myCards}
        teams={teams}
        defaultTeamId={profile.team_id}
      />
    </PageShell>
  )
}
