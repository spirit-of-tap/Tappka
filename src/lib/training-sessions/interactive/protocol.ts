/** postMessage types between the sandboxed preparation page and Tappka. */
export const ARTIFACT_MESSAGE = {
  ready: "tappka:ready",
  storage: "tappka:storage",
  resize: "tappka:resize",
  overflow: "tappka:overflow",
  theme: "tappka:theme",
  /** Page → Tappka: the page has per-person content, so Tappka shows its "Příprava pro" switcher. */
  personalized: "tappka:personalized",
  /** Tappka → page: whose version to show. */
  perspective: "tappka:perspective",
} as const

/**
 * Opaque origin (no allow-same-origin): the page's scripts cannot reach
 * Tappka's cookies, storage, Supabase session or DOM. Popups only so source
 * links open in a new tab; the TS page itself can never be navigated.
 */
export const ARTIFACT_SANDBOX = "allow-scripts allow-popups allow-popups-to-escape-sandbox"

export const ARTIFACT_HEIGHT = { min: 160, max: 20_000, initial: 480 } as const

/** Theme variables handed to the page as --tappka-<name>. */
export const THEME_TOKEN_NAMES = [
  "background",
  "foreground",
  "card",
  "card-foreground",
  "muted",
  "muted-foreground",
  "primary",
  "primary-foreground",
  "border",
  "success",
  "warning",
  "destructive",
  "radius",
] as const

export type ThemeTokenName = (typeof THEME_TOKEN_NAMES)[number]
export type ThemeMode = "light" | "dark"

export interface ArtifactTheme {
  mode: ThemeMode
  tokens: Partial<Record<ThemeTokenName | "font", string>>
}
