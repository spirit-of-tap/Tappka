import { PROJECT_CARD_COPY } from "./constants"
import type { MyReflection } from "./types"

/** Premotorola: what the person wants from the project for their learning (before / at its start). */
export interface Premotorola {
  learningGoals: string | null
  theory: string | null
  skills: string | null
  successCriteria: string | null
}

export const EMPTY_PREMOTOROLA: Premotorola = {
  learningGoals: null,
  theory: null,
  skills: null,
  successCriteria: null,
}

export function toPremotorola(reflection: Pick<
  MyReflection,
  "pre_learning_goals" | "pre_theory" | "pre_skills" | "pre_success_criteria"
> | null): Premotorola {
  if (!reflection) return EMPTY_PREMOTOROLA
  return {
    learningGoals: reflection.pre_learning_goals,
    theory: reflection.pre_theory,
    skills: reflection.pre_skills,
    successCriteria: reflection.pre_success_criteria,
  }
}

export interface MemberCardFields {
  role: string | null
  roleDescription: string | null
  sharePercent: string | number | null
  shareCzk: number | null
  selfEvaluation: string | null
  peerFeedback: string | null
  atp: string | null
  premotorola: Premotorola
  /** Own essays linked to the project as applied theory (ATP). */
  linkedEssayCount: number
  postmotorolaCount: number
}

export interface CardProgress {
  filled: number
  total: number
  /** Labels of the parts still missing, in card order. */
  missing: string[]
}

function hasText(value: string | null): boolean {
  return value !== null && value.trim() !== ""
}

/** A Premotorola counts once its two anchors are there: what I want to learn and how I'll know. */
export function isPremotorolaDone(premotorola: Premotorola): boolean {
  return hasText(premotorola.learningGoals) && hasText(premotorola.successCriteria)
}

/**
 * How complete a member's project card is (the portfolio's "karta projektu" plus the learning
 * cycle). Hours come from Čas, so they never count as missing; the share counts once (% or Kč);
 * ATP is done by a written reflection or a linked essay. Postmotorolas repeat after milestones,
 * so they are tracked separately (`postmotorolaCount`), not as a one-off part.
 */
export function memberCardProgress(card: MemberCardFields): CardProgress {
  const parts: [string, boolean][] = [
    [PROJECT_CARD_COPY.role.label, hasText(card.role)],
    [PROJECT_CARD_COPY.roleDescription.label, hasText(card.roleDescription)],
    ["Premotorola", isPremotorolaDone(card.premotorola)],
    ["Vlastní podíl", card.sharePercent !== null || card.shareCzk !== null],
    [PROJECT_CARD_COPY.selfEvaluation.label, hasText(card.selfEvaluation)],
    [PROJECT_CARD_COPY.peerFeedback.label, hasText(card.peerFeedback)],
    [PROJECT_CARD_COPY.atp.label, hasText(card.atp) || card.linkedEssayCount > 0],
  ]
  const missing = parts.filter(([, done]) => !done).map(([label]) => label)
  return { filled: parts.length - missing.length, total: parts.length, missing }
}

/** "Chybí: popis role, ATP projektu." — labels lowercased except acronyms and names. */
export function formatMissingParts(missing: readonly string[]): string {
  const parts = missing.map((label) =>
    /^\p{Lu}{2}/u.test(label) || label === "Premotorola"
      ? label
      : label.charAt(0).toLocaleLowerCase("cs") + label.slice(1),
  )
  return `Chybí: ${parts.join(", ")}.`
}
