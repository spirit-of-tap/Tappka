# GitHub labels — taxonomy cleanup

Date: 2026-11-23
Status: applied to GitHub on 2026-11-23

## Final label set

Four labels, matching how work actually arrives:

| Label | Description | Color |
| --- | --- | --- |
| `bug` | Something is broken | `#d73a4a` |
| `feature` | We agreed to do it | `#a2eeef` |
| `idea` | Proposal — to discuss, may never happen | `#d876e3` |
| `portfolio` | Comes from the Tiimiakatemia portfolio → strategy → Tappka roadmap | `#5319e7` |

- `bug` / `feature` / `idea` answer *what kind of work is this*. An `idea` that
  gets approved is relabeled `feature`.
- `portfolio` is orthogonal and marks provenance, not scheduling. It replaces
  the old `phase:01…04` and `postponed` labels.

## Why

Audit of all 61 issues before the cleanup:

- Two competing numbering systems (`priority:S/A/B/C/D/F`, 29 issues, and
  `phase:01…04` + `postponed`, 22 issues) that were **never used together**.
- Every `phase:*` label duplicated an existing milestone 1:1 (`Fáze 1–4`), so 22
  issues carried the same information twice. Phase descriptions held deadlines
  (20. 7., 10. 8. …) that were already in the past.
- Type was barely applied: `bug` on 8 issues, `enhancement` on 1; the 27 original
  roadmap issues had no type at all.
- Single labels mixed axes: `priority:D` = "low value **or** another team";
  `priority:F` ("out of scope") overlapped `wontfix`; `postponed` was a status
  pretending to be a phase.
- `documentation`, `good first issue`, `help wanted`, `question`, `invalid`,
  `duplicate`, `wontfix` had **0 uses**.

## Migration mapping (for history)

Roadmap issues 27–49 → `feature`. Out-of-scope item #41 `Ukončení činnosti`
ended up with no label after the cleanup.

`portfolio` + `feature`:

| Former label | Issues |
| --- | --- |
| `phase:01-quick-wins` | 50–59, 76 |
| `phase:02-core-learning` | 60–63, 69 |
| `phase:03-connected` | 64–67 |
| `phase:04-testing` | 74, 75 |
| `postponed` | 68, 70–73 |

`enhancement` → `feature` (#88). Untyped visual bugs #152 and #153 → `bug`.

The old priority ordering (`S`/`A` → now, `B` → next, `C`/`D` → later, `F` → out
of scope) was applied as `priority:now/next/later` first, then removed on request
in favour of a four-label set. The ordering is recoverable from this document and
from the issue milestones in git history, but is not encoded as labels.

## Removed

`phase:01-quick-wins`, `phase:02-core-learning`, `phase:03-connected`,
`phase:04-testing`, `postponed`, `priority:S`, `priority:A`, `priority:B`,
`priority:C`, `priority:D`, `priority:F`, `question`, `enhancement`,
`priority:now`, `priority:next`, `priority:later`, `documentation`, `duplicate`,
`invalid`, `wontfix`, `good first issue`, `help wanted` — 23 → 4.

The four `Fáze 1–4` milestones were deleted; `portfolio` is the only roadmap
signal. Their due dates were stale and 5 open issues sat in expired milestones.

## Result

13 → 4 labels, 0 milestones, no retired labels left on any issue.
Distribution: `feature` 50, `portfolio` 27, `bug` 10. `idea` currently has no
issues — every pre-existing issue was either agreed roadmap work or a bug. #41 is
unlabeled (closed, out of scope).

## Verification

```bash
gh label list                                   # exactly 4
gh api repos/{owner}/{repo}/milestones --jq length   # 0
gh issue list --state all --json number,labels \
  | jq '[.[] | select(([.labels[].name] | map(select(.=="bug" or .=="feature" or .=="idea")) | length) != 1)]'
```

The last query returns `[{"number":41,...}]` — the single out-of-scope issue,
intentionally unlabeled.
