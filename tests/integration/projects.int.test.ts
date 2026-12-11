import { describe, expect, it } from "vitest";
import type { PoolClient } from "pg";

import { withRollback } from "@/tests/setup/tx";
import { insertAuthUser } from "@/tests/setup/factories";
import { asClaims } from "@/tests/setup/rls";
import { readMigrationBySuffix } from "@/tests/setup/testdb";

const UNIQUE_VIOLATION = "23505";
const CHECK_VIOLATION = "23514";
const INSUFFICIENT_PRIVILEGE = "42501";
const HOUR_MS = 3_600_000;

async function seedTeam(client: PoolClient, name: string): Promise<string> {
  const { rows } = await client.query(`insert into public.teams (name) values ($1) returning id`, [name]);
  return rows[0].id as string;
}

async function seedMember(
  client: PoolClient,
  opts: { teamId?: string | null; role?: "student" | "coach" | "admin" } = {},
) {
  const auth = await insertAuthUser(client);
  const { rows: userRows } = await client.query(
    `update public.users set verified_work_email = google_email, verified_work_email_at = now()
     where auth_user_id = $1 returning id`,
    [auth.id],
  );
  const { rows: profileRows } = await client.query(
    `insert into public.profiles (name, work_email, user_id, role, team_id, beta_access_granted_at)
     values ($1, $2, $3, $4, $5, now()) returning id`,
    [`Člen ${auth.email}`, `pr-${auth.id}@studenti.czu.cz`, userRows[0].id, opts.role ?? "student", opts.teamId ?? null],
  );
  return { authUserId: auth.id, profileId: profileRows[0].id as string };
}

async function insertProject(client: PoolClient, name: string, teamId: string, creatorId: string): Promise<string> {
  const { rows } = await client.query(
    `insert into public.projects (name, accounting_team_id, created_by_profile_id, updated_by_profile_id)
     values ($1, $2, $3, $3) returning id`,
    [name, teamId, creatorId],
  );
  return rows[0].id as string;
}

async function join(client: PoolClient, projectId: string, profileId: string): Promise<void> {
  await client.query(`insert into public.project_members (project_id, profile_id) values ($1, $2)`, [
    projectId,
    profileId,
  ]);
}

async function projectTag(client: PoolClient, projectId: string) {
  const { rows } = await client.query(
    `select id, name, direction, team_id from public.time_tags where project_id = $1`,
    [projectId],
  );
  return rows[0] as { id: string; name: string; direction: string; team_id: string | null } | undefined;
}

async function errorCode(promise: Promise<unknown>): Promise<string | undefined> {
  try {
    await promise;
    return undefined;
  } catch (error) {
    return (error as { code?: string }).code;
  }
}

describe("projects schema", () => {
  it("gives every project its own Projekt tag in Čas and keeps its name in sync", async () => {
    await withRollback(async (client) => {
      const teamId = await seedTeam(client, "Tuuli");
      const me = await seedMember(client, { teamId });
      const projectId = await insertProject(client, "Ilma Studio", teamId, me.profileId);

      const tag = await projectTag(client, projectId);
      expect(tag).toMatchObject({ name: "Ilma Studio", direction: "project", team_id: null });

      await client.query(`update public.projects set name = 'Ilma Studio s.r.o. — kavárna a galerie na Žižkově' where id = $1`, [
        projectId,
      ]);
      const renamed = await projectTag(client, projectId);
      // Tag names are capped at 40 characters.
      expect(renamed?.name).toBe("Ilma Studio s.r.o. — kavárna a galerie n");
      expect(renamed?.id).toBe(tag?.id);
    });
  });

  it("rejects a second project with the same name (case- and whitespace-insensitive)", async () => {
    await withRollback(async (client) => {
      const teamA = await seedTeam(client, "Tuuli");
      const teamB = await seedTeam(client, "BASED");
      const me = await seedMember(client, { teamId: teamA });
      await insertProject(client, "Ilma Studio", teamA, me.profileId);

      const code = await errorCode(insertProject(client, "  ilma studio ", teamB, me.profileId));
      expect(code).toBe(UNIQUE_VIOLATION);
    });
  });

  it("validates name, dates and revenue", async () => {
    await withRollback(async (client) => {
      const teamId = await seedTeam(client, "Tuuli");
      const me = await seedMember(client, { teamId });

      await client.query("savepoint empty_name");
      expect(await errorCode(insertProject(client, "   ", teamId, me.profileId))).toBe(CHECK_VIOLATION);
      await client.query("rollback to savepoint empty_name");

      const projectId = await insertProject(client, "Ilma Studio", teamId, me.profileId);
      await client.query("savepoint dates");
      expect(
        await errorCode(
          client.query(`update public.projects set started_on = '2026-09-01', ended_on = '2026-08-01' where id = $1`, [
            projectId,
          ]),
        ),
      ).toBe(CHECK_VIOLATION);
      await client.query("rollback to savepoint dates");

      expect(
        await errorCode(client.query(`update public.projects set revenue_czk = -1 where id = $1`, [projectId])),
      ).toBe(CHECK_VIOLATION);
    });
  });
});

describe("projects RLS", () => {
  it("lets anyone create a project and join it, but only for themselves", async () => {
    await withRollback(async (client) => {
      const teamA = await seedTeam(client, "Tuuli");
      const teamB = await seedTeam(client, "BASED");
      const me = await seedMember(client, { teamId: teamA });
      const other = await seedMember(client, { teamId: teamB });

      await asClaims(client, { sub: me.authUserId });
      const projectId = await insertProject(client, "Ilma Studio", teamA, me.profileId);
      await join(client, projectId, me.profileId);

      await client.query("savepoint add_other");
      expect(await errorCode(join(client, projectId, other.profileId))).toBe(INSUFFICIENT_PRIVILEGE);
      await client.query("rollback to savepoint add_other");

      // A member of another team joins by themselves (crossprojekt), no approval.
      await client.query("reset role");
      await asClaims(client, { sub: other.authUserId });
      await join(client, projectId, other.profileId);
      const { rows } = await client.query(`select profile_id from public.project_members where project_id = $1`, [
        projectId,
      ]);
      expect(rows).toHaveLength(2);
    });
  });

  it("lets only members, coaches and admins edit the project", async () => {
    await withRollback(async (client) => {
      const teamId = await seedTeam(client, "Tuuli");
      const member = await seedMember(client, { teamId });
      const outsider = await seedMember(client, { teamId });
      const coach = await seedMember(client, { role: "coach" });
      const projectId = await insertProject(client, "Ilma Studio", teamId, member.profileId);
      await join(client, projectId, member.profileId);

      await asClaims(client, { sub: outsider.authUserId });
      const outsiderEdit = await client.query(`update public.projects set revenue_czk = 1 where id = $1`, [projectId]);
      expect(outsiderEdit.rowCount).toBe(0);

      await client.query("reset role");
      await asClaims(client, { sub: member.authUserId });
      const memberEdit = await client.query(`update public.projects set revenue_czk = 250000 where id = $1`, [projectId]);
      expect(memberEdit.rowCount).toBe(1);

      await client.query("reset role");
      await asClaims(client, { sub: coach.authUserId });
      const coachEdit = await client.query(`update public.projects set description = 'Kavárna' where id = $1`, [projectId]);
      expect(coachEdit.rowCount).toBe(1);
    });
  });

  it("shows shares to project members only and reflections to their author only", async () => {
    await withRollback(async (client) => {
      const teamId = await seedTeam(client, "Tuuli");
      const me = await seedMember(client, { teamId });
      const mate = await seedMember(client, { teamId });
      const outsider = await seedMember(client, { teamId });
      const coach = await seedMember(client, { role: "coach" });
      const projectId = await insertProject(client, "Ilma Studio", teamId, me.profileId);
      await join(client, projectId, me.profileId);
      await join(client, projectId, mate.profileId);
      await client.query(
        `insert into public.project_member_shares (project_id, profile_id, share_percent, share_czk) values ($1, $2, 40, 100000)`,
        [projectId, me.profileId],
      );
      await client.query(
        `insert into public.project_member_reflections (project_id, profile_id, self_evaluation, atp) values ($1, $2, 'Dobře', 'Lean Startup')`,
        [projectId, me.profileId],
      );

      const visible = async (sub: string) => {
        await client.query("reset role");
        await asClaims(client, { sub });
        const shares = await client.query(`select 1 from public.project_member_shares where project_id = $1`, [projectId]);
        const reflections = await client.query(`select 1 from public.project_member_reflections where project_id = $1`, [
          projectId,
        ]);
        return { shares: shares.rowCount, reflections: reflections.rowCount };
      };

      expect(await visible(me.authUserId)).toEqual({ shares: 1, reflections: 1 });
      expect(await visible(mate.authUserId)).toEqual({ shares: 1, reflections: 0 });
      expect(await visible(outsider.authUserId)).toEqual({ shares: 0, reflections: 0 });
      expect(await visible(coach.authUserId)).toEqual({ shares: 1, reflections: 1 });
    });
  });

  it("sums members' tracked hours across teams", async () => {
    await withRollback(async (client) => {
      const teamA = await seedTeam(client, "Tuuli");
      const teamB = await seedTeam(client, "BASED");
      const me = await seedMember(client, { teamId: teamA });
      const other = await seedMember(client, { teamId: teamB });
      const projectId = await insertProject(client, "Ilma Studio", teamA, me.profileId);
      await join(client, projectId, me.profileId);
      await join(client, projectId, other.profileId);
      const tag = await projectTag(client, projectId);

      await client.query(
        `insert into public.time_entries
           (profile_id, direction, tag_id, started_at, ended_at, duration_ms, source, created_by_profile_id, updated_by_profile_id)
         values ($1, 'project', $2, '2026-11-02T08:00:00Z', '2026-11-02T10:00:00Z', $3, 'manual', $1, $1)`,
        [other.profileId, tag?.id, 2 * HOUR_MS],
      );

      // `me` cannot read the other team's entries, but sees the project hours.
      await asClaims(client, { sub: me.authUserId });
      const entries = await client.query(`select 1 from public.time_entries where profile_id = $1`, [other.profileId]);
      expect(entries.rowCount).toBe(0);

      const { rows } = await client.query(`select profile_id, total_ms from public.project_member_hours($1)`, [
        [projectId],
      ]);
      expect(rows).toEqual([{ profile_id: other.profileId, total_ms: String(2 * HOUR_MS) }]);
    });
  });
});

describe("project images", () => {
  it("lets members, coaches and admins add and remove photos; everyone sees them", async () => {
    await withRollback(async (client) => {
      const teamId = await seedTeam(client, "Tuuli");
      const member = await seedMember(client, { teamId });
      const outsider = await seedMember(client, { teamId });
      const projectId = await insertProject(client, "Ilma Studio", teamId, member.profileId);
      await join(client, projectId, member.profileId);
      const insert = (profileId: string, key = `project-image/${projectId}/a.webp`) =>
        client.query(
          `insert into public.project_images (project_id, storage_key, created_by_profile_id) values ($1, $2, $3) returning id`,
          [projectId, key, profileId],
        );

      await asClaims(client, { sub: outsider.authUserId });
      await client.query("savepoint outsider_insert");
      expect(await errorCode(insert(outsider.profileId))).toBe(INSUFFICIENT_PRIVILEGE);
      await client.query("rollback to savepoint outsider_insert");

      await client.query("reset role");
      await asClaims(client, { sub: member.authUserId });
      const { rows } = await insert(member.profileId);

      // A row may only point at a file of its own project.
      await client.query("savepoint foreign_key");
      expect(await errorCode(insert(member.profileId, "project-image/other-project/a.webp"))).toBe(CHECK_VIOLATION);
      await client.query("rollback to savepoint foreign_key");

      await client.query("reset role");
      await asClaims(client, { sub: outsider.authUserId });
      const visible = await client.query(`select 1 from public.project_images where project_id = $1`, [projectId]);
      expect(visible.rowCount).toBe(1);
      const outsiderDelete = await client.query(`delete from public.project_images where id = $1`, [rows[0].id]);
      expect(outsiderDelete.rowCount).toBe(0);

      await client.query("reset role");
      await asClaims(client, { sub: member.authUserId });
      const memberDelete = await client.query(`delete from public.project_images where id = $1`, [rows[0].id]);
      expect(memberDelete.rowCount).toBe(1);
    });
  });
});

describe("learning cycle (Premotorola, Postmotorola, ATP essays)", () => {
  async function insertEssay(client: PoolClient, authorId: string, published: boolean): Promise<string> {
    const { rows } = await client.query(
      `insert into public.essays (author_profile_id, created_by_profile_id, updated_by_profile_id, published_at)
       values ($1, $1, $1, $2) returning id`,
      [authorId, published ? "2026-11-01T10:00:00Z" : null],
    );
    return rows[0].id as string;
  }

  it("keeps Postmotorolas private to their author and coaches", async () => {
    await withRollback(async (client) => {
      const teamId = await seedTeam(client, "Tuuli");
      const me = await seedMember(client, { teamId });
      const mate = await seedMember(client, { teamId });
      const coach = await seedMember(client, { role: "coach" });
      const projectId = await insertProject(client, "Ilma Studio", teamId, me.profileId);
      await join(client, projectId, me.profileId);
      await join(client, projectId, mate.profileId);

      await asClaims(client, { sub: me.authUserId });
      await client.query(
        `insert into public.project_postmotorolas (project_id, profile_id, milestone, occurred_on, learned)
         values ($1, $2, 'Otevření kavárny', '2026-11-20', 'Plánovat směny dřív')`,
        [projectId, me.profileId],
      );
      // Nobody writes a Postmotorola for someone else.
      await client.query("savepoint foreign_post");
      const code = await errorCode(
        client.query(
          `insert into public.project_postmotorolas (project_id, profile_id, milestone, occurred_on) values ($1, $2, 'X', '2026-11-20')`,
          [projectId, mate.profileId],
        ),
      );
      await client.query("rollback to savepoint foreign_post");
      expect(code).toBe(INSUFFICIENT_PRIVILEGE);

      const count = async (sub: string) => {
        await client.query("reset role");
        await asClaims(client, { sub });
        const { rowCount } = await client.query(`select 1 from public.project_postmotorolas where project_id = $1`, [projectId]);
        return rowCount;
      };
      expect(await count(me.authUserId)).toBe(1);
      expect(await count(mate.authUserId)).toBe(0);
      expect(await count(coach.authUserId)).toBe(1);
    });
  });

  it("links only the member's own published essays, visible to everyone", async () => {
    await withRollback(async (client) => {
      const teamId = await seedTeam(client, "Tuuli");
      const me = await seedMember(client, { teamId });
      const other = await seedMember(client, { teamId });
      const projectId = await insertProject(client, "Ilma Studio", teamId, me.profileId);
      await join(client, projectId, me.profileId);
      const published = await insertEssay(client, me.profileId, true);
      const draft = await insertEssay(client, me.profileId, false);
      const foreign = await insertEssay(client, other.profileId, true);

      await asClaims(client, { sub: me.authUserId });
      const link = (essayId: string) =>
        client.query(`insert into public.project_member_essays (project_id, profile_id, essay_id) values ($1, $2, $3)`, [
          projectId,
          me.profileId,
          essayId,
        ]);
      await link(published);
      for (const [name, essayId] of [["sp_draft", draft], ["sp_foreign", foreign]] as const) {
        await client.query(`savepoint ${name}`);
        expect(await errorCode(link(essayId))).toBe(INSUFFICIENT_PRIVILEGE);
        await client.query(`rollback to savepoint ${name}`);
      }

      await client.query("reset role");
      await asClaims(client, { sub: other.authUserId });
      const { rowCount } = await client.query(`select 1 from public.project_member_essays where project_id = $1`, [projectId]);
      expect(rowCount).toBe(1);
    });
  });
});

describe("Čas Projekt tags → projects backfill", () => {
  /** Puts the database back into the pre-registry state, so the migration can run again. */
  async function restorePreRegistryState(client: PoolClient): Promise<void> {
    await client.query(`drop trigger projects_sync_time_tag on public.projects`);
    await client.query(`alter table public.time_tags drop constraint time_tags_scope_check`);
    await client.query(`alter table public.time_tags add constraint time_tags_scope_check check (
      (team_id is null and system_key is not null and direction in ('training', 'reading'))
      or (team_id is not null and system_key is null and direction in ('practise', 'project')))`);
  }

  async function insertTeamTag(client: PoolClient, teamId: string, creatorId: string, direction: string, name: string) {
    const { rows } = await client.query(
      `insert into public.time_tags (team_id, direction, name, created_by_profile_id, updated_by_profile_id)
       values ($1, $2, $3, $4, $4) returning id`,
      [teamId, direction, name, creatorId],
    );
    return rows[0].id as string;
  }

  async function insertEntry(client: PoolClient, profileId: string, tagId: string, day: string, hours: number) {
    await client.query(
      `insert into public.time_entries
         (profile_id, direction, tag_id, started_at, ended_at, duration_ms, source, created_by_profile_id, updated_by_profile_id)
       values ($1, (select direction from public.time_tags where id = $2), $2, $3::timestamptz,
               $3::timestamptz + make_interval(hours => $4), $4::bigint * ${HOUR_MS}, 'manual', $1, $1)`,
      [profileId, tagId, day, hours],
    );
  }

  it("merges same-named tags across teams into one project and keeps every entry", async () => {
    await withRollback(async (client) => {
      await restorePreRegistryState(client);
      const tuuli = await seedTeam(client, "Tuuli");
      const based = await seedTeam(client, "BASED");
      const anna = await seedMember(client, { teamId: tuuli });
      const ben = await seedMember(client, { teamId: based });

      const ilmaTuuli = await insertTeamTag(client, tuuli, anna.profileId, "project", "Ilma Studio");
      const ilmaBased = await insertTeamTag(client, based, ben.profileId, "project", " ilma studio");
      await insertTeamTag(client, tuuli, anna.profileId, "project", "Kafe");
      const practise = await insertTeamTag(client, tuuli, anna.profileId, "practise", "Ilma Studio");
      await insertEntry(client, anna.profileId, ilmaTuuli, "2026-11-02T08:00:00Z", 1);
      await insertEntry(client, ben.profileId, ilmaBased, "2026-11-02T08:00:00Z", 3);
      await insertEntry(client, anna.profileId, practise, "2026-11-03T08:00:00Z", 2);
      await client.query(`insert into public.time_tag_selections (profile_id, tag_id) values ($1, $2), ($1, $3)`, [
        anna.profileId,
        ilmaTuuli,
        practise,
      ]);

      await client.query(readMigrationBySuffix("_vengeful_sebastian_shaw.sql"));

      const { rows: projects } = await client.query(
        `select id, name, accounting_team_id from public.projects order by name`,
      );
      expect(projects).toHaveLength(2);
      const ilma = projects.find((row) => row.name !== "Kafe");
      // The tag with the most tracked time survives; its team books the project.
      expect(ilma).toMatchObject({ name: "ilma studio", accounting_team_id: based });

      const { rows: tags } = await client.query(
        `select id, team_id, project_id from public.time_tags where direction = 'project' order by name`,
      );
      expect(tags).toHaveLength(2);
      expect(tags.every((tag) => tag.team_id === null && tag.project_id !== null)).toBe(true);

      const { rows: ilmaEntries } = await client.query(
        `select e.profile_id from public.time_entries e join public.time_tags t on t.id = e.tag_id
         where t.project_id = $1 order by e.profile_id`,
        [ilma?.id],
      );
      expect(ilmaEntries).toHaveLength(2);

      const { rows: members } = await client.query(
        `select project_id, profile_id from public.project_members order by project_id, profile_id`,
      );
      const memberSet = members.map((row) => `${row.project_id}:${row.profile_id}`);
      expect(memberSet).toEqual(
        expect.arrayContaining([`${ilma?.id}:${anna.profileId}`, `${ilma?.id}:${ben.profileId}`]),
      );
      const kafeProject = projects.find((row) => row.name === "Kafe");
      expect(memberSet).toContain(`${kafeProject?.id}:${anna.profileId}`);

      // Practise stays a team tag with its selection; Projekt selections are gone.
      const { rows: selections } = await client.query(`select tag_id from public.time_tag_selections where profile_id = $1`, [
        anna.profileId,
      ]);
      expect(selections).toEqual([{ tag_id: practise }]);
      const { rows: practiseRows } = await client.query(`select team_id from public.time_tags where id = $1`, [practise]);
      expect(practiseRows[0].team_id).toBe(tuuli);

      // New projects get their tag from the re-created trigger.
      const newId = await insertProject(client, "Nový projekt", tuuli, anna.profileId);
      expect(await projectTag(client, newId)).toMatchObject({ name: "Nový projekt" });
    });
  });
});
