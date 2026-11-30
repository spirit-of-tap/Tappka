# Feedback → GitHub issues

Date: 2026-11-23
Status: implemented (issue creation needs `GITHUB_ISSUES_TOKEN`; the board reads without it)

## Goal

`/zpetna-vazba` is a friendly, read-only mirror of the repository's non-portfolio
GitHub issues, plus a one-field form that turns a new note into an issue. GitHub
is the source of truth for every status; the app never closes, resolves, or
relabels an issue.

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

- `GET /search/issues?q=repo:spirit-of-tap/Tappka type:issue -label:portfolio&sort=created&order=desc&per_page=100`.
  Portfolio items have their own roadmap and never appear here. The normal
  `/repos/.../issues` endpoint mixes in pull requests — 96 of the first 100
  entries in this repo are PRs — so search is the only cheap way to get issues
  alone.
- Follows pagination up to 10 pages (GitHub's 1000-result search ceiling).
- `cache: 'force-cache'`, `next: { revalidate: 60 }`.
- Works **without** a token (public repo, 10 searches/min); a token raises the
  limit to 30/min.
- Missing token, non-2xx, timeout, or network error → empty list; the board falls
  back to note-only cards, and stored issue links still work.
- Normalizes to `{ number, title, body, state, labels, url, createdAt, comments }`
  and defensively drops any `pull_request` entries and malformed rows.

## UI (redesign, 2026-11-23)

The three-column kanban was replaced: it hid what matters (is anyone listening,
is my idea moving) and wasted space. Goal of the page: people feel they shape
Tappka, and see that the team builds what the community asks for.

Kept deliberately minimal ("less is more"): one `medium` column, no side panel.

```
Zpětná vazba                                              GitHub ↗
┌────────────────────────────────────────────── [Odeslat] ┐  ← one line;
│ Co by Tappce pomohlo?                                    │    details, image
└──────────────────────────────────────────────────────────┘    button and the
 Otevřené 12 │ Hotovo 9 │ Moje 2       Za 30 dní hotovo 2 nápady od vás
 ─────────────────────────────────────────────────────────────
 [💡]  Export rezervací do kalendáře
       Pracujeme na tom   Od tebe   💬 3
 [🐞]  Kalendář duplikuje události
```

- **Composer** is a single input; details, a Nápad/Chyba toggle (→ GitHub
  label `idea` or `bug`), image upload and the "public on GitHub, without your
  name" note appear once something is typed.
- **Tabs**: Otevřené (open, newest first), Hotovo (closed incl. Nebude, newest
  close first), Moje. After posting, the view switches to Moje.
- **Row**: kind icon (lightbulb / bug), title, and a meta line only when there
  is something to say: the stage as a coloured word (beyond Nápad), "Od tebe",
  comments. The 4-step track appears only in the detail, with labels. No preview text, thumbnails or
  dates in the list.
- **Detail** (responsive dialog/drawer): title, author or origin + date, the
  4-step stage track, the issue body and GitHub discussion rendered as
  markdown (team comments highlighted "Tým Tappky"), GitHub link, delete for
  the author or an admin (note only; the issue stays).

### Stages (GitHub is the source of truth)

| Condition | Stage |
| --- | --- |
| closed, `state_reason = not_planned` | `Nebude` (off the track) |
| closed otherwise | `Hotovo` |
| open + `in-progress` or legacy `feature` | `Pracujeme na tom` |
| open + `planned` | `Plánujeme` |
| open otherwise | `Nápad` |
| legacy note, `resolved_at` set / unset | `Hotovo` / `Nápad` |

`bug` is a chip, not a stage. **The team needs `planned` and `in-progress`
labels on GitHub** for the middle steps to show.

"Od komunity" = issue linked to a note, or labelled `idea`.

### No voting

Voting was built and removed: it added noise without helping triage. People
instead say whether they post an idea or a bug. (`feedback_votes` was created
and dropped in two migrations on the same day.)

### Images

`POST /api/feedback/images` (multipart, PNG/JPEG/WebP/GIF, ≤ 5 MB, ≤ 4 per idea)
uploads to the existing public `images` bucket at
`feedback/{profileId}/{ts}-{uuid}.{ext}`. `POST /api/feedback` takes
`{ title, details, kind, imageKeys }`, accepts only keys under the caller's own
prefix, and stores `title\n\ndetails\n\n![Snímek n](publicUrl)` as the note
body; the issue quotes the same body, so GitHub renders the screenshots.
Images are public by design (public repo); the composer says so.

### Rendering GitHub text

Issue and comment bodies are GitHub-flavoured markdown and render as such via
`react-markdown` + `remark-gfm` (`feedback-markdown.tsx`, styled with app
tokens). `skipHtml` drops raw HTML and the default `urlTransform` blocks unsafe
URLs, so the public repo cannot inject markup. Before rendering,
`normalizeFeedbackMarkdown` (pure, tested) drops HTML comments and our footer,
turns GitHub `<img>` tags into markdown images, unquotes our own issues and
removes a first line that repeats the title.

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
- `src/lib/feedback/status.test.ts` — every stage branch incl. not_planned.
- `src/lib/feedback/cards.test.ts` — mirroring, attribution, legacy notes,
  fallback when the issue list is empty, sorting.
- `src/lib/github/issues.test.ts` — create success/422/timeout/no token; search
  query, auth optional, normalization, pagination, caching, failures.
- `src/lib/feedback/content.test.ts` — markdown normalization, round trip.
- `src/lib/feedback/limits.test.ts` — own-image-key check, allowed types.
- `src/lib/feedback/format.test.ts` — Czech relative dates.
- `feedback-board.test.tsx` — tabs and order, kind icon, stage word, Moje,
  shipped line, markdown in detail, composer expand + kind + payload,
  discussion, delete rules.
- `tests/integration/feedback.int.test.ts` — new columns + partial unique index.

## Out of scope

- Two-way sync (closing from the app, archiving on GitHub close).
- Commenting from Tappka (the discussion is read-only; reply on GitHub).
- Backfilling old notes into issues.
- Notifications when one's idea changes stage.
