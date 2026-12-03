import { contentTextFromJson } from "@/lib/essays/content-text"

/** Text left after stripping URLs shorter than this still counts as link-only. */
export const LINK_ONLY_MEANINGFUL_TEXT_MIN_LENGTH = 50

/** Bare URLs typed or pasted as plain text (no link mark). */
const URL_SOURCE = String.raw`(?:https?:\/\/|\bwww\.)[^\s)]+`
const WWW_PREFIX = /^www\./i
/** Only web links are offered as "open the document" — never javascript:, mailto: etc. */
const WEB_URL = /^https?:\/\//i

interface PmNode {
  marks?: Array<{ type?: unknown; attrs?: Record<string, unknown> }>
  content?: unknown
}

function collectLinkHrefs(node: unknown, out: string[]): void {
  if (node === null || typeof node !== "object") return
  const record = node as PmNode
  if (Array.isArray(record.marks)) {
    for (const mark of record.marks) {
      const href = mark.type === "link" ? mark.attrs?.href : undefined
      if (typeof href === "string" && href.trim() !== "") out.push(href.trim())
    }
  }
  if (Array.isArray(record.content)) {
    for (const child of record.content) collectLinkHrefs(child, out)
  }
}

function toWebUrl(raw: string): string | null {
  const url = WWW_PREFIX.test(raw) ? `https://${raw}` : raw
  return WEB_URL.test(url) ? url : null
}

/**
 * First link in the TipTap doc — a link mark's href, otherwise a bare URL in
 * the text. Lets the link-only nudge offer "open the document" so its
 * content can be copied over.
 */
export function findPreparationLink(contentJson: unknown): string | null {
  if (contentJson === null || typeof contentJson !== "object") return null
  const hrefs: string[] = []
  collectLinkHrefs(contentJson, hrefs)
  for (const href of hrefs) {
    const url = toWebUrl(href)
    if (url) return url
  }
  const match = contentTextFromJson(contentJson).match(new RegExp(URL_SOURCE, "i"))
  return match ? toWebUrl(match[0]) : null
}

/** Claude artifacts and chats need a login and expire, so they are never accepted as preparation. */
const BLOCKED_CLAUDE_HOST = /(?:^|\.)claude\.(?:ai|site)$/i
/** A Claude host anywhere in plain text, with or without a scheme; not preceded by a host character. */
const CLAUDE_URL_IN_TEXT = /(?<![\w.-])(?:https?:\/\/)?(?:[\w-]+\.)*claude\.(?:ai|site)(?![\w.-]*\.[a-z])(?:[/?#][^\s)]*)?/gi

export function isBlockedClaudeUrl(raw: string): boolean {
  try {
    const url = new URL(WEB_URL.test(raw) ? raw : `https://${raw}`)
    return BLOCKED_CLAUDE_HOST.test(url.hostname)
  } catch {
    return false
  }
}

function withScheme(raw: string): string {
  return WEB_URL.test(raw) ? raw : `https://${raw}`
}

/**
 * First link to Claude (claude.ai / claude.site) in the TipTap doc — a link
 * mark's href or a URL typed as text. Blocked in every preparation kind, on
 * the client and the API.
 */
export function findBlockedClaudeLink(contentJson: unknown): string | null {
  if (contentJson === null || typeof contentJson !== "object") return null
  const hrefs: string[] = []
  collectLinkHrefs(contentJson, hrefs)
  const fromMark = hrefs.find((href) => isBlockedClaudeUrl(href))
  if (fromMark) return withScheme(fromMark)
  for (const match of contentTextFromJson(contentJson).matchAll(CLAUDE_URL_IN_TEXT)) {
    if (isBlockedClaudeUrl(match[0])) return withScheme(match[0])
  }
  return null
}

/**
 * True when the TipTap doc holds (almost) nothing but a link — e.g. a bare
 * Google Docs URL. Such preparations hide the real content outside Tappka,
 * so the editor nudges to paste the content in before saving.
 */
export function isLinkOnlyPreparation(contentJson: unknown): boolean {
  if (contentJson === null || typeof contentJson !== "object") return false
  const text = contentTextFromJson(contentJson)
  if (text === "") return false
  if (findPreparationLink(contentJson) === null) return false
  return textWithoutUrls(contentJson).length < LINK_ONLY_MEANINGFUL_TEXT_MIN_LENGTH
}

/** The doc's plain text with every URL removed and whitespace collapsed. */
function textWithoutUrls(contentJson: unknown): string {
  return contentTextFromJson(contentJson)
    .replace(new RegExp(URL_SOURCE, "gi"), "")
    .replace(CLAUDE_URL_IN_TEXT, "")
    .replace(/\s+/g, " ")
    .trim()
}
