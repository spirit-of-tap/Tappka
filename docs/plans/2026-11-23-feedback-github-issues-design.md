# Feedback → GitHub issues

Date: 2026-11-23
Status: implemented (needs `GITHUB_ISSUES_TOKEN` to create issues)

## Goal

A note on `/zpetna-vazba` becomes a GitHub issue automatically. GitHub is the
source of truth for progress; the app board is a friendly, read-only view that
lets people watch their idea move.

Decisions taken while designing:

- **Every note posts automatically** (no opt-in checkbox).
- **Progress is read live from GitHub** (one bulk fetch per page load, cached
  60 s). No webhook, no sync table, no cron.
- **GitHub owns status.** The app never resolves, closes, or relabels issues.

## Flow

```
Autor napíše poznámku
        │
        ▼
POST /api/feedback ──► insert into feedback (always succeeds on its own)
        │
        └──► createFeedbackIssue() ──► POST /repos/spirit-of-tap/Tappka/issues
                                              label: idea
                                              title: 1. řádek, max 72 znaků
                                              body:  citace + patička, bez autora
        │
        ▼
row updated with github_issue_number + github_issue_url
        │
        ▼
ZpetnaVazbaPage ──► listActiveFeedback/listArchivedFeedback
                 └─► listIssueStatuses() (1 dotaz, cache 60 s)
                          joined in memory by issue number
        │
        ▼
Karta: text poznámky + autor + badge stavu + "Otevřít na GitHubu"
```

## Data model

One migration on `feedback`:

| Column | Type | Notes |
| --- | --- | --- |
| `github_issue_number` | `integer` | nullable; null = legacy note or GitHub was unavailable |
| `github_issue_url` | `text` | nullable |

Partial unique index on `github_issue_number` (`WHERE github_issue_number IS NOT NULL`)
so one issue cannot be linked to two notes.

`resolved_at` stays untouched: it still classifies pre-GitHub notes. For notes
with an issue, the GitHub state wins and `resolved_at` is ignored. No backfill of
existing notes — they were written when the board was internal and must not be
published retroactively.

## Write path

`src/lib/github/issues.ts` (server module, plain `fetch`, no new dependency):

```ts
createFeedbackIssue({ body }): Promise<{ number, url } | null>
```

- Repo constant `spirit-of-tap/Tappka`; token from `GITHUB_ISSUES_TOKEN`
  (fine-grained PAT, Issues: read + write, this repo only).
- Title: first non-empty line, markdown markers stripped, truncated to 72 chars
  at a word boundary with `…`.
- Body: the note as a block quote, then
  `_Zasláno přes zpětnou vazbu v Tappce._`. **No author name, no profile link** —
  the repo is public and the author link stays in Supabase.
- Label: `idea`.
- Returns `null` on missing token, non-2xx, timeout, or network error. Logs via
  `serverLogger` and never throws into the route.

`POST /api/feedback` keeps its current auth, profile check and 4000-char limit,
then:

1. Inserts the row (unchanged).
2. Calls `createFeedbackIssue()`.
3. Updates the row with the issue number/URL when present.
4. Returns the row, so the card shows the link immediately.

GitHub failure degrades to today's behaviour: the note exists without a link and
without a badge.

### Abuse guard

Issues are public and permanent, so the route also checks how many notes the
author created in the last 24 h; above `MAX_FEEDBACK_PER_DAY` (10) it returns 429
with a Czech message. One count query, no new table.

## Read path

`listIssueStatuses(): Promise<Map<number, IssueStatus>>` in the same module:

- `GET /repos/spirit-of-tap/Tappka/issues?state=all&per_page=100&sort=updated`,
  following `Link: rel="next"` up to 5 pages.
- `next: { revalidate: 60 }` so a burst of page loads costs one GitHub call.
- Entries with `pull_request` are filtered out.
- Returns `{ state: 'open' | 'closed', labels: string[] }` per issue number.
- Missing token → empty map; the board renders without badges and the stored
  links still work.

The page fetches feedback and statuses in parallel and passes the map down through
`FeedbackBoard` → `FeedbackNoteCard`.

## UI

Status is derived, no new labels (`src/lib/feedback/status.ts`, pure + unit-tested):

| Condition | Badge |
| --- | --- |
| no linked issue | `Bez issue` (muted) |
| closed | `Hotovo` |
| open + `feature` | `V přípravě` |
| open + `bug` | `Chyba` |
| open (default, incl. `idea`, `portfolio`) | `Nápad` |

Card additions: badge next to the author line, and an "Otevřít na GitHubu" button
(`ExternalLink` icon) when the URL exists.

Tabs change meaning:

- **Aktivní** — notes whose issue is open, plus notes without an issue.
- **Hotovo** — notes whose issue is closed, plus legacy notes with `resolved_at`.

Removed: the admin resolve/archive buttons and `PATCH /api/feedback/[id]`. Keeping
them would create a second source of truth. `DELETE` stays (authors delete their
own note); the GitHub issue is left alone, since its discussion may be useful.
The archived tab keeps working from `resolved_at` for legacy rows only.

Copy: the form gains one line — "Poznámka se zveřejní jako issue na GitHubu." —
so nobody is surprised that it is public.

## Security / privacy

- Token is server-only, never sent to the browser; fine-grained to one repo.
- Repo is public: note text becomes public, author identity does not.
- Notes are stored before the GitHub call, so a GitHub outage cannot lose data.
- No user-supplied markdown is trusted as HTML; issue body is plain text.
- Rate guard limits accidental or deliberate flooding to 10 issues/day/author.

## Ops

- New env var `GITHUB_ISSUES_TOKEN` in `.env.example`, `.env.local`, and Vercel
  (Production + Preview). Token rotation documented in the design doc.
- If the token is missing in an environment, the board still works; only new
  issues are not created. Log line: `github.issue.create skipped: no token`.

## Tests

- Unit (`src/lib/github/issues.test.ts`): title building (markdown strip,
  72-char cut), payload shape, `createFeedbackIssue` success / 422 / timeout /
  missing token, `listIssueStatuses` pagination + PR filtering.
- Unit (`src/lib/feedback/status.test.ts`): all badge branches.
- Component (`feedback-note-card.test.tsx`): each badge, link present/absent,
  no resolve buttons.
- Integration: inserting `feedback` with the new columns, partial unique index
  rejects a duplicate issue number.
- Component (`new-feedback-form.test.tsx`): public-visibility copy present.

## Out of scope

- Two-way sync (app resolving, GitHub → app archive).
- Mirroring GitHub comments into the board.
- Backfilling old notes.
- Syncing issue edits back into the note text (the note stays the author's words).

## Implementation notes

Files:

- `src/lib/github/issues.ts` — `buildIssueTitle`, `createFeedbackIssue`,
  `listIssueStatuses`. One `fetch`-based module, no GitHub SDK.
- `src/lib/feedback/status.ts` — `deriveFeedbackProgress` + label/class maps.
- `src/lib/feedback/queries.ts` — single `listFeedback`; the active/done split
  moved to the page because it depends on GitHub.
- `src/app/(main)/zpetna-vazba/page.tsx` — fetches feedback and statuses in
  parallel, derives one `Record<id, FeedbackProgress>` for the client board.
- `src/app/api/feedback/route.ts` — rate guard, insert, issue creation, link.
- `src/components/feedback/*` — badge + GitHub link on cards, `Hotovo` tab,
  public-visibility copy on the form.
- `PATCH /api/feedback/[id]` and the resolve buttons were deleted; `DELETE` stays.

Two details worth remembering:

1. **The link update uses `createAdminClient()`.** The only UPDATE policy on
   `feedback` is admin-only, and the note is inserted with the author's own
   client, so a normal update would be rejected by RLS. The service client
   touches exactly one row (`id = data.id`) and only the two new columns.
2. **A fresh note is shown as `Nápad` optimistically** (or `Bez issue` when the
   GitHub call failed) instead of waiting for the next page load.

The schema change is `20261123134922_confused_redwing.sql`: two nullable columns
and a partial unique index, no drops.

Tests: `src/lib/feedback/status.test.ts` (7), `src/lib/github/issues.test.ts` (17),
`feedback-note-card.test.tsx` (12), `feedback-board.test.tsx` (5), plus two
integration cases in `tests/integration/feedback.int.test.ts`.

