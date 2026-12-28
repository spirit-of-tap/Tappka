"use client"

import { useMemo, useState } from "react"
import { Plus, Shuffle } from "lucide-react"

import { HelpDialog } from "@/components/help-dialog"
import { MetricProgress } from "@/components/metrics/metric-progress"
import { MobileFab, MobileFabSpacer } from "@/components/mobile-fab"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { MonthSection } from "@/components/ui/month-section"
import { PageHeader } from "@/components/ui/page-header"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/responsive-dialog"
import { SemesterSeparator } from "@/components/ui/semester-separator"
import { buildCrossRows } from "@/lib/crossfertilizations/rows"
import type { Crossfertilization, JoinedCrossSession } from "@/lib/crossfertilizations/types"
import { getMetric } from "@/lib/metrics/config"
import { getCurrentSemesterRange } from "@/lib/metrics/periods"
import { groupByMonth } from "@/lib/timeline/group-by-month"
import { getSemesterInfo } from "@/lib/timeline/semester-utils"
import { pluralizeCz } from "@/lib/utils/pluralize-cz"

import { CrossForm } from "./cross-form"
import { CrossRow } from "./cross-row"
import { InfoCard } from "./info-card"

const CROSS_METRIC = getMetric("crossfertilizace")
const CROSS_COUNT_FORMS: [string, string, string] = ["cross", "crossy", "crossů"]

interface CrossfertilizationsViewProps {
  sessions: JoinedCrossSession[]
  entries: Crossfertilization[]
  profileId: string
  /** Passed from the server so TS crosses and month groups hydrate against the same time. */
  now: Date
  onboardingYear?: number | null
}

export function CrossfertilizationsView({
  sessions,
  entries: initialEntries,
  profileId,
  now,
  onboardingYear,
}: CrossfertilizationsViewProps) {
  const [entries, setEntries] = useState(initialEntries)
  const [createOpen, setCreateOpen] = useState(false)

  const rows = useMemo(() => buildCrossRows(sessions, entries, now), [sessions, entries, now])
  const { groups } = useMemo(() => groupByMonth(rows, { getDate: (r) => r.startsAt, now }), [rows, now])

  const semesterCount = useMemo(() => {
    const { start, end } = getCurrentSemesterRange(now)
    return rows.filter((r) => {
      const at = new Date(r.startsAt)
      return at >= start && at < end
    }).length
  }, [rows, now])

  function handleSaved(entry: Crossfertilization) {
    setEntries((prev) => [...prev.filter((e) => e.id !== entry.id), entry])
    setCreateOpen(false)
  }

  function handleDeleted(entryId: string) {
    setEntries((prev) => prev.filter((e) => e.id !== entryId))
  }

  const hasAny = rows.length > 0

  return (
    <>
      {/* One shared create dialog: the header button on desktop, the FAB on mobile. */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <PageHeader
          title="Crossfertilizace"
          description="Crossy u jiných týmů a v komunitě, s tím, co sis z nich odnesl:a"
          count={{ value: rows.length, label: pluralizeCz(rows.length, CROSS_COUNT_FORMS) }}
          action={
            <div className="flex items-center gap-2">
              <HelpDialog question="Co je crossfertilizace?">
                <InfoCard />
              </HelpDialog>
              <DialogTrigger asChild>
                <Button size="sm" className="hidden sm:inline-flex">
                  <Plus className="size-4" />
                  Přidat cross
                </Button>
              </DialogTrigger>
            </div>
          }
        />

        {hasAny && (
          <MetricProgress
            goals={[
              { current: semesterCount, target: CROSS_METRIC.target ?? 0, label: "tento semestr" },
              { current: rows.length, target: CROSS_METRIC.totalForStudy ?? 0, label: "za studium" },
            ]}
          />
        )}

        {!hasAny ? (
          <Empty>
            <EmptyMedia variant="icon">
              <Shuffle className="size-6" />
            </EmptyMedia>
            <EmptyHeader>
              <EmptyTitle>Zatím žádné crossy</EmptyTitle>
              <EmptyDescription>
                Přihlas se na cross u TS jiného týmu a po TS se tu objeví sám. Ostatní crossy přidej ručně.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button variant="outline" size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="size-4" />
                Přidat cross
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <div className="space-y-4 sm:space-y-6">
            {groups
              .filter((g) => g.items.length > 0)
              .map((group, idx, activeGroups) => {
                const semesterInfo = getSemesterInfo(group.key, onboardingYear)
                const prevSemesterInfo = idx > 0 ? getSemesterInfo(activeGroups[idx - 1].key, onboardingYear) : null
                const isNewSemester = !prevSemesterInfo || prevSemesterInfo.key !== semesterInfo?.key

                return (
                  <div key={group.key} className="space-y-4">
                    {isNewSemester && semesterInfo && (
                      <SemesterSeparator
                        label={semesterInfo.label}
                        semester={semesterInfo.semester}
                        className={idx === 0 ? "mb-4 mt-1" : "mb-4 mt-8"}
                      />
                    )}
                    <MonthSection label={group.label} count={group.items.length}>
                      {group.items.map((row) => (
                        <CrossRow
                          key={row.key}
                          row={row}
                          profileId={profileId}
                          onSaved={handleSaved}
                          onDeleted={handleDeleted}
                        />
                      ))}
                    </MonthSection>
                  </div>
                )
              })}
          </div>
        )}

        <DialogTrigger asChild>
          <MobileFab label="Přidat cross" />
        </DialogTrigger>

        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Nový cross</DialogTitle>
          </DialogHeader>
          <CrossForm profileId={profileId} onSuccess={handleSaved} onCancel={() => setCreateOpen(false)} />
        </DialogContent>
      </Dialog>
      <MobileFabSpacer />
    </>
  )
}
