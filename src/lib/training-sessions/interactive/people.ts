/** Roles a page can tailor content to. */
export const PREPARATION_PERSON_ROLES = ["facilitace", "tym", "cross", "host"] as const
export type PreparationPersonRole = (typeof PREPARATION_PERSON_ROLES)[number]

/** What a page may know about a person: never ids or e-mails. */
export interface PreparationPerson {
  /** Stable slug of the name, unique within the TS (`ondrej-kulhavy`, `jana-novakova-2`). */
  key: string
  firstName: string
  role: PreparationPersonRole
}

/** A person with their full name, for the AI prompt and Tappka's own switcher — not sent into the page. */
export interface NamedPreparationPerson extends PreparationPerson {
  name: string
}

interface PersonInput {
  id: string
  name: string | null
}

export interface PreparationPeopleInput {
  teamMembers: PersonInput[]
  crosses: PersonInput[]
  facilitatorIds: string[]
}

export function slugifyName(name: string): string {
  const slug = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return slug === "" ? "clovek" : slug
}

function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name
}

/**
 * Everyone coming to the TS — facilitators first, then the team, then crosses,
 * each sorted by name — with keys that stay the same as long as the people do.
 * The same function feeds the AI prompt and the page, so their keys match.
 */
export function buildPreparationPeople({ teamMembers, crosses, facilitatorIds }: PreparationPeopleInput): Map<string, NamedPreparationPerson> {
  const facilitators = new Set(facilitatorIds)
  const teamIds = new Set(teamMembers.map((member) => member.id))
  const entries: Array<{ id: string; name: string; role: PreparationPersonRole }> = [
    ...teamMembers.map((member) => ({ id: member.id, name: member.name ?? "", role: facilitators.has(member.id) ? ("facilitace" as const) : ("tym" as const) })),
    ...crosses.filter((cross) => !teamIds.has(cross.id)).map((cross) => ({ id: cross.id, name: cross.name ?? "", role: "cross" as const })),
  ].filter((entry) => entry.name.trim() !== "")

  const order: Record<PreparationPersonRole, number> = { facilitace: 0, tym: 1, cross: 2, host: 3 }
  entries.sort((a, b) => order[a.role] - order[b.role] || a.name.localeCompare(b.name, "cs"))

  const used = new Map<string, number>()
  const people = new Map<string, NamedPreparationPerson>()
  // Keys are assigned in name order (not role order) so a person's key does not change when their role does.
  for (const entry of [...entries].sort((a, b) => a.name.localeCompare(b.name, "cs") || a.id.localeCompare(b.id))) {
    const base = slugifyName(entry.name)
    const count = (used.get(base) ?? 0) + 1
    used.set(base, count)
    people.set(entry.id, { key: count === 1 ? base : `${base}-${count}`, name: entry.name, firstName: firstNameOf(entry.name), role: entry.role })
  }
  // Re-insert in display order.
  return new Map(entries.map((entry) => [entry.id, people.get(entry.id) as NamedPreparationPerson]))
}

/** The viewer as the page sees them; people outside the participant list are guests ("host"). */
export function viewerPerson(people: Map<string, NamedPreparationPerson>, viewer: { id: string; name: string | null }): NamedPreparationPerson {
  const known = people.get(viewer.id)
  if (known) return known
  const name = viewer.name ?? ""
  return { key: `host-${slugifyName(name)}`, name, firstName: firstNameOf(name), role: "host" }
}

/** Strips full names before anything goes into the sandboxed page. */
export function toPagePerson({ key, firstName, role }: NamedPreparationPerson): PreparationPerson {
  return { key, firstName, role }
}
