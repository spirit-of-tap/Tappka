# Projekty — registr projektů

Date: 2026-12-08 · Branch: `feat/projekty`

## Why

Projects are the core of studying at TAP (playbook 26/27, "Nové projekty": ≥ 3 members,
mostly TAP, booked under a TAP team company; metric 1 new project / year). Until now the
"karta projektu" lived in the individual portfolio (Excel). The module gives it weight in
Tappka: a place people come back to reflect on their role, and a public showcase of who
works on what (Komunita profiles, team pages).

## Decisions (with the product owner)

- **One shared project, one card per member.** The project exists once (name, logo,
  description, links, period, total revenue). Each member has their own card from the
  portfolio template: role, role description, self-evaluation, feedback from others, hours,
  share (% and Kč), ATP (Applying Theory to Practice).
- **Accounting team is mandatory.** Every project is invoiced / booked under exactly one team
  company (`accounting_team_id`), e.g. Ilma Studio under Tuuli. Members may come from any team
  (crossprojekty).
- **Projects are always public; no duplicates.** Name is unique (case-/whitespace-insensitive,
  `projects_name_key`); the "Přidat projekt" dialog shows look-alike names (trigram similarity,
  client-side) and offers joining instead.
- **Joining is free.** Anyone joins a project themselves, no approval.
- **Card is filled once and edited when things change** (as in the portfolio). Periodic
  reflections / in-app peer feedback are a possible later extension.
- **Visibility.** Public: project, revenue, members, roles, hours. Project members + coaches:
  shares. Only the person + coaches: self-evaluation, feedback, ATP.
- **Hours come from Čas.** The Čas "Projekt" tags *are* the projects: every project owns one
  `time_tags` row (`project_id`, no team). Čas offers the projects the person is a member of; a
  new name typed in the Čas picker creates (or joins) a project.

## Data model

| Table | Holds | Read | Write |
|---|---|---|---|
| `projects` | name, description, logo, links, dates, accounting team, revenue | everyone | insert: anyone (as creator); update: members, coaches, admins; delete: coaches, admins |
| `project_members` | role, role description | everyone | self, coaches, admins |
| `project_member_shares` | share % / Kč | members of the project, coaches, admins | self, coaches, admins |
| `project_member_reflections` | self-evaluation, peer feedback, ATP | self, coaches, admins | self |

Custom SQL (`20261208171447_vengeful_sebastian_shaw.sql`):
- trigger `projects_sync_time_tag` — creates / renames the project's Čas tag (name capped at 40);
- function `project_member_hours(uuid[])` (security definer) — hours per member across teams;
- backfill: every existing Projekt team tag becomes a project; same names across teams merge
  (the tag with most tracked time survives, its team becomes the accounting team; entries move
  to it); everyone who tracked time on it + its creator become members; Projekt tag selections
  are dropped; `time_tags_scope_check` now allows Projekt tags only with `project_id`.

## UI

- `/projekty` — "Moje projekty" (role, hours, card completeness bar → reason to come back) and
  "Všechny projekty" (logo cards, search by project / team / person, team filter).
- `/projekty/[id]` — one `bg-hero` panel (mark, name, accounting team + IČO, description, links,
  revenue / hours / people / period), "Moje karta projektu" (public / project-internal / private
  parts labelled), members with roles, hours bar and (for members) shares.
- Komunita profile tab "Projekty"; team page tab "Projekty" (projects booked under the team).
- Čas: picker for Projekt says "projekt", links to Projekty; settings list one's projects
  read-only instead of show/hide switches.
- Logo upload reuses `PictureUpload` (context `project`, square crop, `avatars` bucket).

## Left for later

- Monthly financial report of projects (team portfolio) — not part of this module.
- Merging look-alike (not identical) project names after the backfill: coaches can rename;
  a merge tool may be needed once real data is in.
- In-app peer feedback / periodic reflections.
