import type { PreparationPerson } from "./people"
import type { PreparationStateData } from "./state"
import type { ArtifactTheme } from "./protocol"
import { ARTIFACT_SHIM, BOOT_ELEMENT_ID } from "./shim"

const SCRIPT_CDNS = "https://cdnjs.cloudflare.com https://cdn.jsdelivr.net https://unpkg.com"

/**
 * Defence in depth on top of the opaque-origin sandbox: no network calls,
 * forms or base-URL tricks; scripts and styles only inline or from the CDNs
 * the AI prompt allows. 'unsafe-eval' because AI-built React pages compile
 * JSX in the browser.
 */
export const ARTIFACT_CSP = [
  "default-src 'none'",
  `script-src 'unsafe-inline' 'unsafe-eval' ${SCRIPT_CDNS}`,
  `style-src 'unsafe-inline' https://fonts.googleapis.com ${SCRIPT_CDNS}`,
  "font-src https://fonts.gstatic.com data:",
  "img-src https: data: blob:",
  "media-src https:",
  "frame-src https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com",
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
].join("; ")

/** JSON safe inside <script>: no "<" (no </script>, no <!--) and no JS line separators. */
function scriptSafeJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029")
}

/** CSS values come from our own computed styles; strip anything that could end the declaration or the block. */
function cssSafe(value: string): string {
  return value.replace(/[<>{};]/g, "")
}

function themeStyle(theme: ArtifactTheme): string {
  const declarations = Object.entries(theme.tokens)
    .map(([name, value]) => `--tappka-${name}:${cssSafe(String(value))};`)
    .join("")
  return `:root{${declarations}color-scheme:${theme.mode === "dark" ? "dark" : "light"};}`
}

export interface ArtifactSrcdocInput {
  html: string
  state: PreparationStateData
  theme: ArtifactTheme
  /** Who is looking. Only key, first name and role — never ids or e-mails. */
  viewer?: PreparationPerson | null
  /** Everyone coming to the TS, same shape as `viewer`. */
  people?: PreparationPerson[]
  /** Whose version to show first; defaults to the viewer. */
  perspective?: string | null
}

/**
 * The document for <iframe srcdoc>. The prelude goes first, before the page's
 * own doctype: the HTML parser files leading meta/style/script into <head>,
 * then ignores the page's later doctype/<head> and merges <html> attributes —
 * so the CSP and shim always run before any page script, whatever shape the
 * pasted HTML has.
 */
export function buildArtifactSrcdoc({ html, state, theme, viewer = null, people = [], perspective = null }: ArtifactSrcdocInput): string {
  const boot = { state, theme, viewer, people, perspective: perspective ?? viewer?.key ?? null }
  return [
    "<!doctype html>",
    `<meta http-equiv="Content-Security-Policy" content="${ARTIFACT_CSP}">`,
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<style>${themeStyle(theme)}</style>`,
    `<script type="application/json" id="${BOOT_ELEMENT_ID}">${scriptSafeJson(boot)}</script>`,
    `<script>${ARTIFACT_SHIM}</script>`,
    html,
  ].join("")
}
