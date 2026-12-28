import { PRAGUE_TIME_ZONE } from "@/lib/training-sessions/constants"

import type { Crossfertilization, CrossReflection, CrossRow, JoinedCrossSession } from "./types"

const DATE_FORMAT = new Intl.DateTimeFormat("cs-CZ", { timeZone: PRAGUE_TIME_ZONE, day: "numeric", month: "numeric", year: "numeric" })
const TIME_FORMAT = new Intl.DateTimeFormat("cs-CZ", { timeZone: PRAGUE_TIME_ZONE, hour: "2-digit", minute: "2-digit" })

function reflectionOf(entry: Crossfertilization | undefined): CrossReflection {
  return {
    coach: entry?.coach ?? null,
    goal: entry?.goal ?? null,
    takeaway: entry?.takeaway ?? null,
    learningContractLink: entry?.learning_contract_link ?? null,
  }
}

function fromSession(session: JoinedCrossSession, entry: Crossfertilization | undefined): CrossRow {
  return {
    key: session.id,
    entryId: entry?.id ?? null,
    trainingSessionId: session.id,
    kind: "training_session",
    hostTeam: session.team?.name ?? null,
    startsAt: session.starts_at,
    endsAt: session.ends_at,
    topic: session.topic,
    ...reflectionOf(entry),
  }
}

function fromManualEntry(entry: Crossfertilization & { starts_at: string }): CrossRow {
  return {
    key: entry.id,
    entryId: entry.id,
    trainingSessionId: null,
    kind: entry.kind,
    hostTeam: entry.host_team,
    startsAt: entry.starts_at,
    endsAt: entry.ends_at,
    topic: entry.topic,
    ...reflectionOf(entry),
  }
}

/**
 * The student's cross table: every finished, not cancelled TS they joined as a cross,
 * merged with what they wrote to it, plus their manual crosses. Newest first.
 *
 * A TS cross shows up on its own once the TS ends; a saved TS row only adds the
 * student's reflection and never overrides the TS's team, date or topic.
 */
export function buildCrossRows(
  sessions: JoinedCrossSession[],
  entries: Crossfertilization[],
  now: Date,
): CrossRow[] {
  const entryBySession = new Map(
    entries.filter((e) => e.training_session_id != null).map((e) => [e.training_session_id, e]),
  )

  const sessionRows = sessions
    .filter((s) => s.cancelled_at == null && new Date(s.ends_at) <= now)
    .map((s) => fromSession(s, entryBySession.get(s.id)))

  const manualRows = entries
    .filter((e): e is Crossfertilization & { starts_at: string } => e.training_session_id == null && e.starts_at != null)
    .map(fromManualEntry)

  return [...sessionRows, ...manualRows].sort((a, b) => b.startsAt.localeCompare(a.startsAt))
}

function isBlank(value: string | null): boolean {
  return (value ?? "").trim().length === 0
}

/** The two reflection fields the portfolio asks for on every cross. */
export function needsReflection(row: CrossReflection): boolean {
  return isBlank(row.takeaway) || isBlank(row.learningContractLink)
}

/** "27.10.2026 10:00–13:00", the way the portfolio sheet writes "Datum a čas". */
export function formatCrossDateTime(startsAt: string, endsAt: string | null): string {
  const date = DATE_FORMAT.format(new Date(startsAt)).replace(/\s/g, "")
  const start = TIME_FORMAT.format(new Date(startsAt))
  return endsAt ? `${date} ${start}–${TIME_FORMAT.format(new Date(endsAt))}` : `${date} ${start}`
}
