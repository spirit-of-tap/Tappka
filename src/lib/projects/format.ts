import { pluralizeCz } from "@/lib/utils/pluralize-cz"

const MS_PER_HOUR = 3_600_000

const CZK_FORMAT = new Intl.NumberFormat("cs-CZ", { style: "currency", currency: "CZK", maximumFractionDigits: 0 })
const MONTH_FORMAT = new Intl.DateTimeFormat("cs-CZ", { month: "long", year: "numeric", timeZone: "UTC" })

export function formatCzk(value: number): string {
  return CZK_FORMAT.format(value)
}

/** Whole hours, e.g. "320 h"; under an hour shows "< 1 h", nothing tracked "0 h". */
export function formatTrackedHours(ms: number): string {
  if (ms <= 0) return "0 h"
  const hours = ms / MS_PER_HOUR
  if (hours < 1) return "< 1 h"
  return `${Math.round(hours).toLocaleString("cs-CZ")} h`
}

export function formatSharePercent(value: string | number): string {
  const number = typeof value === "string" ? Number(value) : value
  return `${number.toLocaleString("cs-CZ", { maximumFractionDigits: 2 })} %`
}

/** Month names in the genitive, as Czech needs after "od" / "do" ("od května 2026"). */
const MONTHS_GENITIVE = [
  "ledna",
  "února",
  "března",
  "dubna",
  "května",
  "června",
  "července",
  "srpna",
  "září",
  "října",
  "listopadu",
  "prosince",
] as const

function formatMonth(isoDate: string): string {
  return MONTH_FORMAT.format(new Date(`${isoDate}T00:00:00Z`))
}

function formatMonthGenitive(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`)
  return `${MONTHS_GENITIVE[date.getUTCMonth()]} ${date.getUTCFullYear()}`
}

/** "od května 2025", "září 2025 – květen 2026", or `null` when no dates are set. */
export function formatProjectPeriod(startedOn: string | null, endedOn: string | null): string | null {
  if (startedOn && endedOn) {
    const start = formatMonth(startedOn)
    const end = formatMonth(endedOn)
    return start === end ? start : `${start} – ${end}`
  }
  if (startedOn) return `od ${formatMonthGenitive(startedOn)}`
  if (endedOn) return `do ${formatMonthGenitive(endedOn)}`
  return null
}

/** A project is running unless its end date has passed. */
export function isProjectRunning(endedOn: string | null, today: Date = new Date()): boolean {
  if (endedOn === null) return true
  return new Date(`${endedOn}T23:59:59Z`).getTime() >= today.getTime()
}

export function formatMemberCount(count: number): string {
  return `${count} ${pluralizeCz(count, ["člověk", "lidé", "lidí"])}`
}

export function formatProjectCount(count: number): string {
  return `${count} ${pluralizeCz(count, ["projekt", "projekty", "projektů"])}`
}

/** Display form of a stored link: no protocol, no "www.", no trailing slash. */
export function displayUrl(url: string): string {
  return url.replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/$/, "")
}

/** Up to two initials for a logo placeholder: "Ilma Studio" → "IS". */
export function projectInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const initials = words.slice(0, 2).map((word) => word[0]?.toLocaleUpperCase("cs") ?? "")
  return initials.join("") || "?"
}
