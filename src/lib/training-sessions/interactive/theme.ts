import { THEME_TOKEN_NAMES, type ArtifactTheme } from "./protocol"

/** App fonts are self-hosted by next/font and unreachable from the sandbox; the prompt loads Roboto from Google Fonts. */
const ARTIFACT_FONT = "Roboto, system-ui, sans-serif"

/** Current Tappka colours (any palette, light/dark/dim) as the page's --tappka-* tokens. */
export function readThemeTokens(root: HTMLElement): ArtifactTheme {
  const style = getComputedStyle(root)
  const tokens: ArtifactTheme["tokens"] = { font: ARTIFACT_FONT }
  for (const name of THEME_TOKEN_NAMES) {
    const value = style.getPropertyValue(`--${name}`).trim()
    if (value !== "") tokens[name] = value
  }
  return { mode: root.classList.contains("dark") ? "dark" : "light", tokens }
}

/** Attributes on <html> that change the theme: next-themes class, palette, dark shade. */
export const THEME_ATTRIBUTES = ["class", "data-palette", "data-shade"] as const
