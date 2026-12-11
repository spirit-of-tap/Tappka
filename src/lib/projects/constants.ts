export const PROJECTS_PATH = "/projekty"

export function projectPath(projectId: string): string {
  return `${PROJECTS_PATH}/${projectId}`
}

/** Same limits as the DB checks in db/schema/projects.ts. */
export const PROJECT_LIMITS = {
  nameMax: 60,
  descriptionMax: 2000,
  roleMax: 80,
  roleDescriptionMax: 2000,
  reflectionMax: 5000,
  urlMax: 300,
  /** Revenue / share in whole CZK; 1 bn is far beyond any student project. */
  czkMax: 1_000_000_000,
} as const

/** Social / web links of a project, in display order. */
export const PROJECT_LINK_FIELDS = [
  { key: "website_url", label: "Web", placeholder: "ilmastudio.cz" },
  { key: "instagram_url", label: "Instagram", placeholder: "instagram.com/ilmastudio" },
  { key: "facebook_url", label: "Facebook", placeholder: "facebook.com/ilmastudio" },
  { key: "linkedin_url", label: "LinkedIn", placeholder: "linkedin.com/company/ilmastudio" },
  { key: "tiktok_url", label: "TikTok", placeholder: "tiktok.com/@ilmastudio" },
] as const

export type ProjectLinkKey = (typeof PROJECT_LINK_FIELDS)[number]["key"]

/** Project photos (gallery on the project page). */
export const PROJECT_GALLERY = {
  maxImages: 12,
  /** Longest edge after resizing in the browser; photos are never cropped. */
  maxEdge: 2000,
  quality: 0.85,
  format: "image/webp",
  acceptedTypes: ["image/jpeg", "image/png", "image/webp"],
  maxFileBytes: 10 * 1024 * 1024,
} as const

/** How many look-alike projects the "add project" dialog offers before creating a new one. */
export const SIMILAR_PROJECTS_LIMIT = 4
/** Minimum similarity (0–1) for a project to be offered as a possible duplicate. */
export const SIMILAR_PROJECT_THRESHOLD = 0.35

/** Copy of the card fields, from the individual portfolio's "karta projektu". */
export const PROJECT_CARD_COPY = {
  role: { label: "Role v projektu", placeholder: "Např. vedení projektu, marketing, finance" },
  roleDescription: {
    label: "Popis role",
    placeholder: "Jaké činnosti v projektu děláš",
  },
  selfEvaluation: {
    label: "Vlastní hodnocení role",
    placeholder: "Jak se ti v roli daří, co ti jde a co ne",
  },
  peerFeedback: {
    label: "Zpětná vazba od ostatních",
    placeholder: "Co ti k tvé roli řekli ostatní z projektu",
  },
  atp: {
    label: "ATP projektu",
    placeholder: "Jakou teorii (knihy, TS) jsi v projektu vyzkoušel:a, jak a co se stalo",
    hint: "Applying Theory to Practice: co z teorie jsi v projektu vyzkoušel:a a jak to dopadlo",
  },
  sharePercent: { label: "Vlastní podíl v %" },
  shareCzk: { label: "Vlastní podíl v Kč" },
} as const

export const PROJECT_MESSAGES = {
  nameRequired: "Napiš název projektu",
  nameTooLong: `Název může mít nejvýš ${PROJECT_LIMITS.nameMax} znaků`,
  nameTaken: "Projekt s tímhle názvem už existuje, připoj se k němu",
  accountingTeamRequired: "Vyber tým, pod který projekt účetně spadá",
  invalidUrl: "Tohle nevypadá jako odkaz",
  invalidDates: "Konec projektu nemůže být před začátkem",
  invalidCzk: "Zadej celé kladné číslo v Kč",
  invalidPercent: "Podíl musí být mezi 0 a 100 %",
  tooLong: "Text je moc dlouhý",
  generic: "Něco se nepovedlo, zkus to prosím znovu",
} as const

/** Postgres unique violation (`projects_name_key`). */
export const UNIQUE_VIOLATION = "23505"

/** Premotorola (before the project) — playbook: what the project should give my learning. */
export const PREMOTOROLA_QUESTIONS = [
  { key: "learningGoals", column: "pre_learning_goals", label: "Co se chci v projektu naučit?", placeholder: "Např. vést obchodní jednání, plánovat cash flow" },
  { key: "theory", column: "pre_theory", label: "Jakou teorii chci vyzkoušet?", placeholder: "Knihy, modely nebo témata z TS, které chceš v projektu použít" },
  { key: "skills", column: "pre_skills", label: "Jaké dovednosti chci procvičit?", placeholder: "Např. prezentování, vyjednávání, finanční řízení" },
  { key: "successCriteria", column: "pre_success_criteria", label: "Jak poznám, že se to povedlo?", placeholder: "Co bude jinak, co budeš umět, jaké číslo chceš vidět" },
] as const

/** Postmotorola (after a milestone) — playbook / Team Academy post-motorola questions. */
export const POSTMOTOROLA_QUESTIONS = [
  { key: "went_well", label: "Co šlo dobře?" },
  { key: "went_badly", label: "Co šlo špatně?" },
  { key: "learned", label: "Co jsem se naučil:a?" },
  { key: "do_better", label: "Co příště udělám lépe?" },
  { key: "into_practice", label: "Jak to převedu do praxe?" },
] as const

export const LEARNING_LIMITS = {
  premotorolaMax: 3000,
  postmotorolaMax: 3000,
  milestoneMax: 120,
} as const

/** A Postmotorola older than this nudges the member to reflect again. */
export const POSTMOTOROLA_STALE_DAYS = 45
