import { describe, expect, it } from "vitest"

import {
  checkPreparationInput,
  CLAUDE_LINK_MESSAGE,
  INTERACTIVE_HTML_REQUIRED_MESSAGE,
} from "./preparation-input"

const LONG_SUMMARY = "Projdeme si základy vyjednávání a vyzkoušíme si je na krátkých modelových situacích."
const PAGE = "<!doctype html><html><body><h1>Kvíz</h1></body></html>"

function doc(text: string, href?: string) {
  const node = href ? { type: "text", text, marks: [{ type: "link", attrs: { href } }] } : { type: "text", text }
  return { type: "doc", content: [{ type: "paragraph", content: [node] }] }
}

describe("checkPreparationInput", () => {
  it("refuses a Claude link in a rich preparation", () => {
    const input = { kind: "rich" as const, contentJson: doc("Příprava", "https://claude.ai/public/artifacts/1"), interactiveHtml: null }
    expect(checkPreparationInput(input)).toBe(CLAUDE_LINK_MESSAGE)
  })

  it("refuses a Claude link pasted instead of the page", () => {
    const input = { kind: "interactive" as const, contentJson: doc(""), interactiveHtml: "https://claude.ai/public/artifacts/1" }
    expect(checkPreparationInput(input)).toBe(CLAUDE_LINK_MESSAGE)
  })

  it("keeps the soft link-only rule for rich text (Notion, Google Docs)", () => {
    const input = { kind: "rich" as const, contentJson: doc("https://www.notion.so/abc"), interactiveHtml: null }
    expect(checkPreparationInput(input)).toBeNull()
  })

  it("requires page code for an interactive preparation", () => {
    for (const html of [null, "", "   ", "https://www.notion.so/abc", "jen text bez značek"]) {
      const input = { kind: "interactive" as const, contentJson: doc(LONG_SUMMARY), interactiveHtml: html }
      expect(checkPreparationInput(input)).toBe(INTERACTIVE_HTML_REQUIRED_MESSAGE)
    }
  })

  it("needs no text for an interactive preparation", () => {
    expect(checkPreparationInput({ kind: "interactive", contentJson: { type: "doc", content: [] }, interactiveHtml: PAGE })).toBeNull()
  })

  it("accepts a valid interactive preparation and a plain rich one", () => {
    expect(checkPreparationInput({ kind: "interactive", contentJson: doc(LONG_SUMMARY), interactiveHtml: PAGE })).toBeNull()
    expect(checkPreparationInput({ kind: "rich", contentJson: doc(LONG_SUMMARY), interactiveHtml: null })).toBeNull()
  })
})
