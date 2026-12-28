import { redirect } from "next/navigation"

import { FeatureComingSoon } from "@/components/beta/feature-coming-soon"
import { CrossfertilizationsView } from "@/components/crossfertilizations/crossfertilizations-view"
import { PageShell } from "@/components/ui/page-shell"
import { getSessionProfile } from "@/lib/auth/session"
import { listCrossEntries, listJoinedCrossSessions } from "@/lib/crossfertilizations/queries"
import { canAccessFeature, type BetaCohort } from "@/lib/feature-access"
import { createClient } from "@/lib/supabase/server"

export const metadata = {
  title: "Crossfertilizace",
  description: "Crossy u jiných týmů a v komunitě, s tím, co sis z nich odnesl:a",
}

export default async function CrossyPage() {
  const supabase = await createClient()
  const { data: claimsData } = await supabase.auth.getClaims()
  if (!claimsData?.claims?.sub) redirect("/auth/login")

  const profile = await getSessionProfile()
  if (!profile) redirect("/auth/login")
  if (
    !canAccessFeature(
      {
        role: profile.role,
        beta_access_granted_at: profile.beta_access_granted_at,
        beta_cohort: ((profile as unknown as { beta_cohort: BetaCohort }).beta_cohort ?? "A") as BetaCohort,
      },
      "crossfertilization",
    )
  ) {
    return <FeatureComingSoon featureName="Crossfertilizace" />
  }

  const [sessions, entries] = await Promise.all([
    listJoinedCrossSessions(supabase, profile.id),
    listCrossEntries(supabase, profile.id),
  ])

  // One reference time for the server render and hydration: which TS already
  // ended and the month grouping must agree on both sides.
  const now = new Date()

  return (
    <PageShell className="max-w-5xl">
      <CrossfertilizationsView
        sessions={sessions}
        entries={entries}
        profileId={profile.id}
        now={now}
        onboardingYear={profile.team?.onboardingYear ?? null}
      />
    </PageShell>
  )
}
