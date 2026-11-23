# GitHub labels — taxonomy cleanup

Date: 2026-11-23
Status: applied to GitHub on 2026-11-23

## Why

The repo has 23 labels but no consistent vocabulary. Audit of all 61 issues:

- `priority:S/A/B/C/D/F` (6 levels, 29 issues) and `phase:01…04` + `postponed`
  (22 issues) are two competing numbering systems that are **never used together**.
- Every `phase:*` label duplicated an existing milestone 1:1 (`Fáze 1–4`), so 22
  issues carried the same information twice. Phase descriptions held deadlines
  (20. 7., 10. 8. …) that are all in the past.
- Type was barely applied: `bug` on 8 issues, `enhancement` on 1. The 27 original
  roadmap issues had no type at all.
- No label said *where* the work is (čtení, eseje, dashboard, CRM, finance, auth, tým).
- Single labels mixed axes: `priority:D` = "low value **or** another team";
  `priority:F` ("out of scope") overlapped `wontfix`; `postponed` was a status
  pretending to be a phase.
- `documentation`, `good first issue`, `help wanted`, `question`, `invalid`,
  `duplicate`, `wontfix` had **0 uses**.

## Target taxonomy

Three questions, one label each where it matters: *what is it*, *where did it come
from*, *how soon*.

### Kind — exactly one per issue

| Label | Description | Color |
| --- | --- | --- |
| `bug` | Něco nefunguje | `#d73a4a` |
| `feature` | Dohodnutá práce, kterou budeme dělat | `#a2eeef` |
| `idea` | Návrh k diskusi — možná se bude implementovat | `#d876e3` |

`feature` replaces `enhancement` (renamed, keeps issue #88). An `idea` that gets
approved is relabeled `feature`.

### Source — optional, orthogonal

| Label | Description | Color |
| --- | --- | --- |
| `portfolio` | Vychází z portfolia TAP a strategie převodu do Tappky | `#5319e7` |

`portfolio` replaces `phase:01…04` and `postponed`. It marks provenance, not
scheduling — the same issue is also `feature` and has a priority.

### Priority — one per issue

| Label | Description | Color |
| --- | --- | --- |
| `priority:now` | Dělá se teď | `#b60205` |
| `priority:next` | Další v pořadí | `#fbca04` |
| `priority:later` | Až bude čas | `#0e8a16` |

### Kept unchanged (standard triage)

`duplicate`, `invalid`, `wontfix`, `documentation`, `good first issue`,
`help wanted`.

### Removed

`phase:01-quick-wins`, `phase:02-core-learning`, `phase:03-connected`,
`phase:04-testing`, `postponed`, `priority:S`, `priority:A`, `priority:B`,
`priority:C`, `priority:D`, `priority:F`, `question` (folded into `idea`).
Result: 23 labels → 13.

## Migration mapping

Priority:

- `S`, `A` → `priority:now`
- `B` → `priority:next`
- `C`, `D` → `priority:later`
- `F` → no priority; issue #41 (`Ukončení činnosti`) → `wontfix`

`portfolio` + priority, derived from the phase each issue was in (the phases and
priorities were already aligned, so this preserves intent):

| Source | Issues | Adds |
| --- | --- | --- |
| `phase:01-quick-wins` | 50–59, 76 | `portfolio`, `priority:now`, `feature` |
| `phase:02-core-learning` | 60–63, 69 | `portfolio`, `priority:next`, `feature` |
| `phase:03-connected` | 64–67 | `portfolio`, `priority:next`, `feature` |
| `phase:04-testing` | 74, 75 | `portfolio`, `priority:later`, `feature` |
| `postponed` | 68, 70–73 | `portfolio`, `priority:later`, `feature` |

Roadmap issues 27–49: `feature` plus the mapped priority (no `portfolio`; they
predate the portfolio labels).

Untyped issues:

- #152 (TAP logo unreadable in dark mode), #153 (admin comments shown as coach
  feedback) → `bug`
- #150, #196 already `bug`

## Milestones

Delete `Fáze 1 — Quick Wins`, `Fáze 2 — Core Learning Modules`,
`Fáze 3 — Connected Modules`, `Fáze 4 — Dashboard & Testing`. `portfolio` is the
only roadmap signal; the due dates are stale and 5 open issues sit in expired
milestones.

## Execution order

1. Rename `enhancement` → `feature`; create `idea`, `portfolio`,
   `priority:now/next/later`.
2. Add new labels to issues (never remove the old ones yet).
3. Delete the retired labels — GitHub removes them from issues automatically.
4. Delete the four milestones via `gh api -X DELETE …/milestones/{n}`.
5. Verify: 13 labels, zero `phase:*`, zero `priority:[SABCDEF]`, zero milestones,
   every issue not marked `wontfix` has exactly one kind label.

## Result

Applied on 2026-11-23: 13 labels, 0 milestones, no retired labels left on any
issue. Distribution: `feature` 50, `portfolio` 27, `priority:next` 21,
`priority:now` 20, `priority:later` 14, `bug` 10, `wontfix` 1.

Intentionally left without a kind label: #41 `Ukončení činnosti` (`wontfix`
only — it is the out-of-scope item, not agreed work).

Open issues without a priority after migration: #152 and #196 (bugs). They were
untyped before the cleanup, so no priority could be derived from history.

## Verification queries

```bash
gh label list                                   # 13 labels
gh issue list --state all --label "phase:01-quick-wins"   # empty
gh api repos/{owner}/{repo}/milestones          # empty
gh issue list --state all --json number,labels \
  | jq '[.[] | select(([.labels[].name] | map(select(.=="bug" or .=="feature" or .=="idea")) | length) != 1) | select([.labels[].name] | index("wontfix") | not)]'
```

The final query must return `[]`.

