-- Projekty: Čas Projekt tags become projects of the Projekty registry.
--
-- Until now a Projekt tag belonged to one team. From now on every project (shared across
-- teams, booked under one accounting team) owns exactly one Projekt tag, so existing time
-- entries keep pointing at the same tag rows and no tracked time is lost:
--   1. Projekt tags with the same name (case-insensitive) in several teams merge into one
--      project; the tag with the most tracked time survives and its team becomes the
--      project's accounting team. Entries of the merged tags move to the surviving tag.
--   2. Everyone who tracked time on the tag (and its creator) becomes a project member.
--   3. The tag loses its team (`team_id` NULL) and gets `project_id`; per-person tag
--      selections for Projekt tags are dropped — membership decides what Čas offers.
--   4. `time_tags_scope_check` is replaced (same text as db/schema/time-tracking.ts).
--   5. Trigger `projects_sync_time_tag` creates / renames the tag of new projects.
--   6. Function `project_member_hours` sums members' tracked hours across teams
--      (time_entries RLS only shows one's own team).

-- ── 1–3. Backfill ─────────────────────────────────────────────────────────────────
CREATE TEMP TABLE "project_tag_backfill" ON COMMIT DROP AS
SELECT
	t."id" AS "tag_id",
	t."team_id",
	t."name",
	t."created_at",
	t."created_by_profile_id",
	lower(btrim(t."name")) AS "name_key",
	coalesce((SELECT sum(e."duration_ms") FROM "time_entries" e WHERE e."tag_id" = t."id"), 0) AS "tracked_ms"
FROM "time_tags" t
WHERE t."direction" = 'project';--> statement-breakpoint

-- One row per project: the surviving tag of each name group plus the new project id.
CREATE TEMP TABLE "project_tag_survivor" ON COMMIT DROP AS
SELECT DISTINCT ON ("name_key")
	"name_key",
	"tag_id" AS "survivor_tag_id",
	"team_id",
	"name",
	"created_by_profile_id",
	gen_random_uuid() AS "project_id"
FROM "project_tag_backfill"
ORDER BY "name_key", "tracked_ms" DESC, "created_at", "tag_id";--> statement-breakpoint

INSERT INTO "projects" ("id", "name", "accounting_team_id", "created_at", "updated_at", "created_by_profile_id", "updated_by_profile_id")
SELECT
	s."project_id",
	btrim(s."name"),
	s."team_id",
	(SELECT min(b."created_at") FROM "project_tag_backfill" b WHERE b."name_key" = s."name_key"),
	now(),
	s."created_by_profile_id",
	s."created_by_profile_id"
FROM "project_tag_survivor" s;--> statement-breakpoint

-- Members: everyone who tracked time on any tag of the group, plus the tag creators.
INSERT INTO "project_members" ("project_id", "profile_id")
SELECT DISTINCT s."project_id", e."profile_id"
FROM "project_tag_survivor" s
JOIN "project_tag_backfill" b ON b."name_key" = s."name_key"
JOIN "time_entries" e ON e."tag_id" = b."tag_id"
UNION
SELECT DISTINCT s."project_id", b."created_by_profile_id"
FROM "project_tag_survivor" s
JOIN "project_tag_backfill" b ON b."name_key" = s."name_key"
WHERE b."created_by_profile_id" IS NOT NULL;--> statement-breakpoint

-- Entries of merged duplicates move to the surviving tag.
UPDATE "time_entries" e SET "tag_id" = s."survivor_tag_id"
FROM "project_tag_backfill" b
JOIN "project_tag_survivor" s ON s."name_key" = b."name_key"
WHERE e."tag_id" = b."tag_id" AND b."tag_id" <> s."survivor_tag_id";--> statement-breakpoint

DELETE FROM "time_tag_selections" sel
USING "project_tag_backfill" b
WHERE sel."tag_id" = b."tag_id";--> statement-breakpoint

DELETE FROM "time_tags" t
USING "project_tag_backfill" b
WHERE t."id" = b."tag_id"
	AND t."id" NOT IN (SELECT "survivor_tag_id" FROM "project_tag_survivor");--> statement-breakpoint

-- ── 4. Scope check: Projekt tags belong to a project, not a team ──────────────────
ALTER TABLE "time_tags" DROP CONSTRAINT "time_tags_scope_check";--> statement-breakpoint

UPDATE "time_tags" t SET "team_id" = NULL, "project_id" = s."project_id"
FROM "project_tag_survivor" s
WHERE t."id" = s."survivor_tag_id";--> statement-breakpoint

ALTER TABLE "time_tags" ADD CONSTRAINT "time_tags_scope_check" CHECK ((
		("time_tags"."team_id" IS NULL AND "time_tags"."system_key" IS NOT NULL AND "time_tags"."project_id" IS NULL AND "time_tags"."direction" IN ('training', 'reading'))
		OR ("time_tags"."team_id" IS NOT NULL AND "time_tags"."system_key" IS NULL AND "time_tags"."project_id" IS NULL AND "time_tags"."direction" = 'practise')
		OR ("time_tags"."team_id" IS NULL AND "time_tags"."system_key" IS NULL AND "time_tags"."project_id" IS NOT NULL AND "time_tags"."direction" = 'project')
	));--> statement-breakpoint

-- ── 5. Every project owns one Čas tag ─────────────────────────────────────────────
-- Tag names are capped at 40 characters, project names at 60: the tag keeps a prefix.
create or replace function public.sync_project_time_tag()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	if tg_op = 'INSERT' then
		insert into public.time_tags (direction, name, project_id, created_by_profile_id, updated_by_profile_id)
		values ('project', left(btrim(new.name), 40), new.id, new.created_by_profile_id, new.created_by_profile_id)
		on conflict (project_id) where project_id is not null do nothing;
	elsif new.name is distinct from old.name then
		update public.time_tags
		set name = left(btrim(new.name), 40), updated_at = now(), updated_by_profile_id = new.updated_by_profile_id
		where project_id = new.id;
	end if;
	return new;
end;
$$;--> statement-breakpoint

create trigger projects_sync_time_tag
after insert or update of name on public.projects
for each row execute function public.sync_project_time_tag();--> statement-breakpoint

-- ── 6. Tracked hours per project member ───────────────────────────────────────────
-- Projects are public, so their members' hours are too; entries themselves stay private.
create or replace function public.project_member_hours(p_project_ids uuid[])
returns table (project_id uuid, profile_id uuid, total_ms bigint)
language sql
stable
security definer
set search_path = ''
as $$
	select t.project_id, e.profile_id, sum(e.duration_ms)::bigint as total_ms
	from public.time_tags t
	join public.time_entries e on e.tag_id = t.id
	join public.project_members m on m.project_id = t.project_id and m.profile_id = e.profile_id
	where t.project_id = any(p_project_ids)
		and e.duration_ms is not null
	group by t.project_id, e.profile_id;
$$;--> statement-breakpoint

revoke all on function public.project_member_hours(uuid[]) from public, anon;--> statement-breakpoint
grant execute on function public.project_member_hours(uuid[]) to authenticated;--> statement-breakpoint
revoke all on function public.sync_project_time_tag() from public, anon, authenticated;
