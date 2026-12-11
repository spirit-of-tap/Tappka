import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"

import { MY_CARD_ANCHOR, MyCardNudge } from "@/components/projects/my-card-nudge"
import { MyCardSection } from "@/components/projects/my-card-section"
import { ProjectActions } from "@/components/projects/project-actions"
import { ProjectGallery } from "@/components/projects/project-gallery"
import { ProjectAbout, ProjectFacts, ProjectHeader } from "@/components/projects/project-hero"
import { ProjectMembers } from "@/components/projects/project-members"
import { ProjectTheorySection } from "@/components/projects/project-theory"
import { PageBack } from "@/components/ui/page-back"
import { PageShell } from "@/components/ui/page-shell"
import { getSessionProfile } from "@/lib/auth/session"
import { PROJECTS_PATH } from "@/lib/projects/constants"
import { toPremotorola } from "@/lib/projects/card-progress"
import { getProject, listAccountingTeams, listMyPublishedEssays } from "@/lib/projects/queries"
import { createClient } from "@/lib/supabase/server"

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

interface ProjectPageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { id } = await params
  if (!UUID_PATTERN.test(id)) return { title: "Projekt" }
  const supabase = await createClient()
  const { data } = await supabase.from("projects").select("name").eq("id", id).maybeSingle()
  return { title: data?.name ?? "Projekt" }
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { id } = await params
  if (!UUID_PATTERN.test(id)) notFound()

  const profile = await getSessionProfile()
  if (!profile) redirect("/auth/login")

  const supabase = await createClient()
  const [project, teams] = await Promise.all([getProject(supabase, id, profile.id), listAccountingTeams(supabase)])
  if (!project) notFound()

  const me = project.members.find((member) => member.profile.id === profile.id)
  const myEssays = me ? await listMyPublishedEssays(supabase, profile.id) : []
  const myLinkedEssays = project.theory.filter((item) => item.profile.id === profile.id).map((item) => item.essay)
  const isStaff = profile.role === "coach" || profile.role === "admin"
  const isMember = me !== undefined
  const myShare = project.shares[profile.id]

  const myCard = me
    ? {
        role: me.role,
        roleDescription: me.roleDescription,
        sharePercent: myShare?.share_percent ?? null,
        shareCzk: myShare?.share_czk ?? null,
        selfEvaluation: project.myReflection?.self_evaluation ?? null,
        peerFeedback: project.myReflection?.peer_feedback ?? null,
        atp: project.myReflection?.atp ?? null,
        premotorola: toPremotorola(project.myReflection),
        linkedEssayCount: myLinkedEssays.length,
        postmotorolaCount: project.myPostmotorolas.length,
      }
    : null

  return (
    <PageShell size="full" className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageBack href={PROJECTS_PATH} label="Projekty" />
        <ProjectActions
          project={project}
          teams={teams}
          profileId={profile.id}
          isMember={isMember}
          canEdit={isMember || isStaff}
        />
      </div>

      <ProjectHeader project={project} />

      <ProjectGallery
        projectId={project.id}
        projectName={project.name}
        profileId={profile.id}
        images={project.images}
        canEdit={isMember || isStaff}
      />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="min-w-0 space-y-10">
          <ProjectAbout project={project} />
          <ProjectMembers project={project} showShares={isMember || isStaff} />
          <ProjectTheorySection theory={project.theory} />
          {me && myCard && (
            <div id={MY_CARD_ANCHOR} className="scroll-mt-6">
              <MyCardSection
                projectId={project.id}
                projectName={project.name}
                profileId={profile.id}
                trackedMs={me.trackedMs}
                card={myCard}
                postmotorolas={project.myPostmotorolas}
                linkedEssays={myLinkedEssays}
                myEssays={myEssays}
              />
            </div>
          )}
        </div>

        <aside className="order-first space-y-4 lg:sticky lg:top-6 lg:order-none">
          <ProjectFacts project={project} />
          {myCard && <MyCardNudge card={myCard} lastPostmotorolaOn={project.myPostmotorolas[0]?.occurred_on ?? null} />}
        </aside>
      </div>
    </PageShell>
  )
}
