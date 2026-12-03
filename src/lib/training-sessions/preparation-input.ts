import { findBlockedClaudeLink, isBlockedClaudeUrl } from "./preparation-links"

export const PREPARATION_KINDS = ["rich", "interactive"] as const
export type PreparationKind = (typeof PREPARATION_KINDS)[number]

/** Matches the DB check on training_session_preparations.interactive_html (bytes). */
export const INTERACTIVE_HTML_MAX_BYTES = 512_000

export const CLAUDE_LINK_MESSAGE =
  "Artefakt z Clauda časem zmizí a s ním i příprava v historii TS. Nahraj ho do Tappky jako interaktivní přípravu, nebo sem vlož rovnou text."
export const INTERACTIVE_HTML_REQUIRED_MESSAGE = "Nahraj soubor se stránkou (.html) nebo vlož její kód – ne odkaz."
export const INTERACTIVE_HTML_TOO_LARGE_MESSAGE = "Stránka je moc velká. Obrázky do ní vkládej odkazem, ne přímo do kódu."

/** Any HTML element or doctype — a bare URL or plain sentence is not page code. */
const HTML_TAG = /<(?:!doctype|[a-z][a-z0-9-]*)[\s>/]/i

export interface PreparationInputCheck {
  kind: PreparationKind
  contentJson: unknown
  interactiveHtml: string | null
}

export function interactiveHtmlBytes(html: string): number {
  return new TextEncoder().encode(html).length
}

/** Whether uploaded or pasted content is a usable page. Returns a Czech message, or null. */
export function checkInteractiveHtml(raw: string | null): string | null {
  const html = raw?.trim() ?? ""
  if (html !== "" && !/\s/.test(html) && isBlockedClaudeUrl(html)) return CLAUDE_LINK_MESSAGE
  if (html === "" || !HTML_TAG.test(html)) return INTERACTIVE_HTML_REQUIRED_MESSAGE
  if (interactiveHtmlBytes(html) > INTERACTIVE_HTML_MAX_BYTES) return INTERACTIVE_HTML_TOO_LARGE_MESSAGE
  return null
}

/**
 * Rules shared by the editor and the API. Returns a Czech message for the
 * first broken rule, or null. An interactive preparation is only the page —
 * no text (the API stores an empty document). The soft "link-only" warning for rich text is
 * not here: it stays a dismissible dialog on the client.
 */
export function checkPreparationInput(input: PreparationInputCheck): string | null {
  if (input.kind === "interactive") return checkInteractiveHtml(input.interactiveHtml)
  return findBlockedClaudeLink(input.contentJson) !== null ? CLAUDE_LINK_MESSAGE : null
}
