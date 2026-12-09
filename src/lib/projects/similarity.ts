import { SIMILAR_PROJECT_THRESHOLD, SIMILAR_PROJECTS_LIMIT } from "./constants"

/** Same rule as the DB unique index `projects_name_key`: `lower(btrim(name))`. */
export function projectNameKey(name: string): string {
  return name.trim().toLocaleLowerCase("cs")
}

/** Lowercase, no diacritics, no punctuation, single spaces: "Ilma-Studio s.r.o." → "ilma studio s r o". */
export function normalizeProjectName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("cs")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
}

function trigrams(value: string): Set<string> {
  const padded = `  ${value} `
  const grams = new Set<string>()
  for (let index = 0; index < padded.length - 2; index += 1) grams.add(padded.slice(index, index + 3))
  return grams
}

/**
 * Similarity of two project names in 0–1 (trigram Dice coefficient on normalised names).
 * One name containing the other ("Ilma" vs "Ilma Studio") counts as a strong match.
 */
export function projectNameSimilarity(a: string, b: string): number {
  const left = normalizeProjectName(a)
  const right = normalizeProjectName(b)
  if (left === "" || right === "") return 0
  if (left === right) return 1

  const shorter = left.length <= right.length ? left : right
  const longer = shorter === left ? right : left
  const containment = shorter.length >= 3 && longer.includes(shorter) ? 0.8 : 0

  const leftGrams = trigrams(left)
  const rightGrams = trigrams(right)
  let shared = 0
  for (const gram of leftGrams) if (rightGrams.has(gram)) shared += 1
  const dice = (2 * shared) / (leftGrams.size + rightGrams.size)

  return Math.max(dice, containment)
}

/** Existing projects whose name looks like `query`, best first (possible duplicates). */
export function findSimilarProjects<T extends { name: string }>(
  query: string,
  projects: readonly T[],
  limit: number = SIMILAR_PROJECTS_LIMIT,
): T[] {
  if (normalizeProjectName(query).length < 2) return []
  return projects
    .map((project) => ({ project, score: projectNameSimilarity(query, project.name) }))
    .filter(({ score }) => score >= SIMILAR_PROJECT_THRESHOLD)
    .sort((a, b) => b.score - a.score || a.project.name.localeCompare(b.project.name, "cs"))
    .slice(0, limit)
    .map(({ project }) => project)
}

/** The project with exactly this name (DB uniqueness rule), if any. */
export function findProjectByName<T extends { name: string }>(name: string, projects: readonly T[]): T | undefined {
  const key = projectNameKey(name)
  return projects.find((project) => projectNameKey(project.name) === key)
}
