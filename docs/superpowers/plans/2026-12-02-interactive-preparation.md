# Interactive Preparation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A TS preparation is either rich text or an interactive sandboxed HTML page with a required summary; interactive pages persist per-person `localStorage` to the DB; Claude links are blocked in both kinds.

**Architecture:** `kind` + `interactive_html` on `training_session_preparations`; new private `training_session_preparation_state` table. The page renders the HTML in `<iframe sandbox="allow-scripts …" srcdoc>` with a Tappka prelude (CSP meta, theme tokens, localStorage shim). The parent bridges `postMessage` → `/preparation/state` API.

**Tech Stack:** Next.js (repo version), supabase-js, Drizzle (schema only), zod, Tiptap, vitest, Testcontainers.

**Spec:** `docs/superpowers/specs/2026-12-02-interactive-preparation-design.md`

## Global Constraints

- Interactive HTML ≤ 512000 bytes; state snapshot ≤ 100 KB (JSON bytes), ≤ 500 keys, key ≤ 200 chars, string values.
- Summary for interactive: text without URLs ≥ `LINK_ONLY_MEANINGFUL_TEXT_MIN_LENGTH` (50).
- Blocked hosts: `claude.ai`, `*.claude.ai`, `claude.site`, `*.claude.site`.
- iframe sandbox: `allow-scripts allow-popups allow-popups-to-escape-sandbox` only.
- Czech copy gender-neutral; semantic tokens only; shared primitives (Button, AlertDialog, toast, ToggleGroup, Textarea).

## Review Focus

- `</script>` or U+2028 inside saved state/HTML must not break out of the prelude script.
- HTML fragment without `<head>`/`<html>` still gets the prelude first.
- Messages from any window other than the frame are ignored.
- Rich-text save with a Claude link is refused by the API even if the client is bypassed.
- Switching kind back to rich clears `interactive_html` (DB check stays satisfied).

---

### Task 1: Schema + migration + RLS tests
Files: `db/schema/training-sessions.ts`, generated migration, `tests/integration/ts-preparation-state.int.test.ts`.
Tests: owner reads/writes own row; other person sees 0 rows and cannot insert with foreign `profile_id`; outsider cannot write for unpublished other-team TS but can for published; interactive check rejects `kind='interactive'` with null html; existing rows default `kind='rich'`.

### Task 2: Claude link blocking
Files: `src/lib/training-sessions/preparation-links.ts` (+ test).
Produces: `findBlockedClaudeLink(contentJson: unknown): string | null`, `isBlockedClaudeUrl(url: string): boolean`.
Tests: link mark `https://claude.ai/public/artifacts/x` → returns it; bare `claude.site/…` text → returns; `sub.claude.ai` → blocked; `notclaude.ai`, `claude.ai.evil.com` → null.

### Task 3: Preparation input validation + API
Files: `src/lib/training-sessions/validation.ts`, `src/lib/training-sessions/preparation-input.ts` (+ test), `src/app/api/training-sessions/[id]/preparation/route.ts`.
Produces: `preparationInputSchema` with `kind`, `interactiveHtml`; `checkPreparationInput(input): string | null` (Czech error or null).
Tests: claude link → `CLAUDE_LINK_MESSAGE`; interactive w/o html → `INTERACTIVE_HTML_REQUIRED_MESSAGE`; html that is just a URL → same; short summary → `SUMMARY_REQUIRED_MESSAGE`; valid → null.

### Task 4: State API
Files: `src/lib/training-sessions/interactive/state.ts` (+ test), `src/app/api/training-sessions/[id]/preparation/state/route.ts`.
Produces: `preparationStateSchema`, `PREPARATION_STATE_LIMITS`, `GET/PUT/DELETE`.
Tests: >500 keys rejected; 100 KB+1 rejected; non-string value rejected.

### Task 5: srcdoc builder + shim + theme
Files: `src/lib/training-sessions/interactive/{srcdoc,shim,theme}.ts` (+ tests).
Produces: `buildArtifactSrcdoc({ html, state, theme }): string`, `readThemeTokens(root: Element): ThemeTokens`, `ARTIFACT_SANDBOX`, message type constants.
Tests: prelude before artifact head content; fragment wrapped; `</script>` and U+2028 escaped; CSP meta present with `connect-src 'none'`.

### Task 6: ArtifactFrame + state bridge
Files: `src/components/training-sessions/interactive/{artifact-frame,use-preparation-state}.tsx` (+ component test).
Tests: ignores messages whose `source` ≠ frame; resize message sets clamped height; storage message calls `onStateChange`.

### Task 7: AI prompt
Files: `src/lib/training-sessions/interactive/ai-prompt.ts` (+ test). `buildAiPrompt({ topic }): string`, `TAPPKA_PROMPT_VERSION = 1`.

### Task 8: Editor + viewer UI
Files: `preparation-panel.tsx` (+ test), `interactive/interactive-preparation-editor.tsx`, `interactive/interactive-preparation-view.tsx`, `copy-preparation-button.tsx`, `types.ts` (detail select), `ts/[id]/page.tsx`.
Tests: kind toggle shows code field + prompt button; Claude link note visible and dialog has no „Uložit jen odkaz"; viewer renders frame with label „Tvoje odpovědi vidíš jen ty".

### Task 9: Verify
`pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm test:integration`; manual light/dark check.
