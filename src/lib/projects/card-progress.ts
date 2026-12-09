import { PROJECT_CARD_COPY } from "./constants"

export interface MemberCardFields {
  role: string | null
  roleDescription: string | null
  sharePercent: string | number | null
  shareCzk: number | null
  selfEvaluation: string | null
  peerFeedback: string | null
  atp: string | null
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

/**
 * How complete a member's project card is (the portfolio's "karta projektu"). Hours come
 * from Čas, so they never count as missing; the share counts once (% or Kč).
 */
export function memberCardProgress(card: MemberCardFields): CardProgress {
  const parts: [string, boolean][] = [
    [PROJECT_CARD_COPY.role.label, hasText(card.role)],
    [PROJECT_CARD_COPY.roleDescription.label, hasText(card.roleDescription)],
    ["Vlastní podíl", card.sharePercent !== null || card.shareCzk !== null],
    [PROJECT_CARD_COPY.selfEvaluation.label, hasText(card.selfEvaluation)],
    [PROJECT_CARD_COPY.peerFeedback.label, hasText(card.peerFeedback)],
    [PROJECT_CARD_COPY.atp.label, hasText(card.atp)],
  ]
  const missing = parts.filter(([, done]) => !done).map(([label]) => label)
  return { filled: parts.length - missing.length, total: parts.length, missing }
}

/** "Chybí: popis role, ATP projektu." — labels lowercased except acronyms. */
export function formatMissingParts(missing: readonly string[]): string {
  const parts = missing.map((label) =>
    /^\p{Lu}{2}/u.test(label) ? label : label.charAt(0).toLocaleLowerCase("cs") + label.slice(1),
  )
  return `Chybí: ${parts.join(", ")}.`
}
