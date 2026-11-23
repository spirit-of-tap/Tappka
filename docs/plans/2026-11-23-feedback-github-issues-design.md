# Feedback → GitHub issues

Date: 2026-11-23
Status: implemented (issue creation needs `GITHUB_ISSUES_TOKEN`; the board reads without it)

## Goal

`/zpetna-vazba` is a friendly, read-only mirror of the repository's GitHub
issues, plus a one-field form that turns a new note into an issue. GitHub is the
source of truth for every status; the app never closes, resolves, or relabels an
issue.

Decisions taken while designing:

- **Every new note posts automatically** to GitHub.
- **The board mirrors all 61 issues**, not only notes written in the app. The 27
  `portfolio` roadmap items and the bugs are visible from day one.
- **Progress is read live** from GitHub (one search call per page load, cached
  60 s). No webhook, no sync table, no cron.
- **Notes remain in Supabase** for three things GitHub cannot provide: the author
  behind an issue (the repo is public, so identity must not be posted), legacy
  notes that never got an issue, and per-author rate limiting.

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
revalidatePath('/zpetna-vazba')

ZpetnaVazbaPage
        ├─► listFeedback()        ── všechny poznámky
        └─► listGitHubIssues()    ── GET /search/issues?q=repo:… type:issue (cache 60 s)
                    │
                    ▼
        buildFeedbackCards(issues, notes)
                    │
                    ▼
        Karty: titulek issue + stav + autor (když je znám) + odkaz
```

## Data model

`feedback` gained two nullable columns:

| Column | Type | Notes |
| --- | --- | --- |
| `github_issue_number` | `integer` | null = legacy note or GitHub was unavailable |
| `github_issue_url` | `text` | nullable |

Partial unique index on `github_issue_number` (`WHERE github_issue_number IS NOT NULL`)
so one issue cannot be linked to two notes.

`resolved_at` is kept only for pre-GitHub notes: for linked issues the GitHub
state wins and `resolved_at` is ignored. No backfill — old notes were written
when the board was internal and must not be published retroactively.

## Write path

`src/lib/github/issues.ts` (server module, plain `fetch`, no dependency):
`createFeedbackIssue({ body }): Promise<{ number, url } | null>`

- Repo constant `spirit-of-tap/Tappka`; token from `GITHUB_ISSUES_TOKEN`
  (fine-grained PAT, Issues: read + write on this repo only).
- Title: first non-empty line, markdown markers stripped, truncated to 72 chars
  at a word boundary with `…` (`src/lib/feedback/title.ts`, also used for
  note-only cards).
- Body: the note as a block quote, then
  `_Zasláno přes zpětnou vazbu v Tappce._`. **No author name or profile link.**
- Label: `idea`.
- Returns `null` on missing token, non-2xx, timeout (5 s), or network error. Logs
  through `serverLogger` and never throws into the route.

`POST /api/feedback`:

1. Auth, profile check, 4000-char limit, then a count query: more than
   `MAX_FEEDBACK_PER_DAY` (10) in 24 h → 429.
2. Insert the row.
3. Create the issue, then link it back. The update uses `createAdminClient()`
   because the only UPDATE policy on `feedback` is admin-only; it touches one row
   and only the two new columns.
4. `revalidatePath('/zpetna-vazba')` so the next visit sees the issue.
5. Return the row; on any GitHub failure the note still exists, just without a
   link or badge.

## Read path

`listGitHubIssues(): Promise<GitHubIssue[]>`:

- `GET /search/issues?q=repo:spirit-of-tap/Tappka type:issue&sort=created&order=desc&per_page=100`.
  The normal `/repos/.../issues` endpoint mixes in pull requests — 96 of the
  first 100 entries in this repo are PRs — so search is the only cheap way to get
  issues alone.
- Follows pagination up to 10 pages (GitHub's 1000-result search ceiling).
- `cache: 'force-cache'`, `next: { revalidate: 60 }`.
- Works **without** a token (public repo, 10 searches/min); a token raises the
  limit to 30/min.
- Missing token, non-2xx, timeout, or network error → empty list; the board falls
  back to note-only cards, and stored issue links still work.
- Normalizes to `{ number, title, body, state, labels, url, createdAt, comments }`
  and defensively drops any `pull_request` entries and malformed rows.

## UI

`buildFeedbackCards(issues, notes)` (pure, unit-tested) produces one card per
issue, attaching the note author when `github_issue_number` matches, and a card
per note whose issue is missing from the list.

Status is derived, no new labels:

| Condition | Badge |
| --- | --- |
| issue closed | `Hotovo` |
| open + `feature` | `V přípravě` |
| open + `bug` | `Chyba` |
| open (incl. `idea`, `portfolio`) | `Nápad` |
| note with no issue, unresolved | `Bez issue` |
| note with no issue, `resolved_at` set | `Hotovo` |

Card content: issue title, note text when known (otherwise the issue body,
clamped to 3 lines), status badge, author + role when linked, date, comment
count, "Otevřít na GitHubu". No resolve/archive buttons; `PATCH /api/feedback/[id]`
was deleted. `DELETE` stays: deleting a note removes its card, while an
issue-backed card stays and only loses attribution (the GitHub issue is not
deleted).

Tabs: **Aktivní** (open issues + unresolved legacy notes) and **Hotovo** (closed
issues + resolved legacy notes), newest first.

The form gains one line: "Poznámka se zveřejní jako issue na veřejném GitHubu.
Jméno u ní uvedené nebude."

## Security / privacy

- Token is server-only, never shipped to the browser; fine-grained to one repo.
- Repo is public: note text becomes public, author identity does not.
- Notes are stored before the GitHub call, so an outage cannot lose data.
- Issue body is plain text derived from user input, no HTML.
- 10 issues/day/author limits accidental or deliberate flooding.
- Reads are public and cacheable; no user data leaves the app.

## Ops

- `GITHUB_ISSUES_TOKEN` in `.env.example`, `.env.local`, Vercel Production +
  Preview. Without it: board works (public read), issue creation silently skips
  with log line `github.issue.create skipped: GITHUB_ISSUES_TOKEN is not set`.
- Token rotation: generate a new fine-grained PAT, replace the env var, redeploy.

## Tests

- `src/lib/feedback/title.test.ts` — markdown stripping, 72-char cut.
- `src/lib/feedback/status.test.ts` — every badge branch.
- `src/lib/feedback/cards.test.ts` — mirroring, attribution, legacy notes,
  fallback when the issue list is empty, sorting.
- `src/lib/github/issues.test.ts` — create success/422/timeout/no token; search
  query, auth optional, normalization, pagination, caching, failures.
- `feedback-card.test.tsx` — title/body, badges, author, comments, link,
  admin-only delete, issue-only card has no delete.
- `feedback-board.test.tsx` — tabs, optimistic new card, delete keeps issue card.
- `new-feedback-form.test.tsx` — public-visibility copy.
- `tests/integration/feedback.int.test.ts` — new columns + partial unique index.

## Out of scope

- Two-way sync (closing from the app, archiving on GitHub close).
- Mirroring GitHub comments into cards (only the count is shown).
- Backfilling old notes into issues.
- A "my ideas only" filter.
