import { describe, expect, it } from "vitest";
import type { PoolClient } from "pg";

import { insertAuthUser } from "@/tests/setup/factories";
import { asClaims } from "@/tests/setup/rls";
import { withRollback } from "@/tests/setup/tx";

async function insertPerson(client: PoolClient, name: string, teamId: string | null) {
  const auth = await insertAuthUser(client);
  const { rows: userRows } = await client.query(
    "update public.users set verified_work_email = google_email, verified_work_email_at = now() where auth_user_id = $1 returning id",
    [auth.id],
  );
  const { rows } = await client.query(
    `insert into public.profiles (name, work_email, user_id, team_id, role)
     values ($1, $2, $3, $4, 'student') returning id`,
    [name, `state-${name.toLowerCase()}-${auth.id.slice(0, 8)}@studenti.czu.cz`, userRows[0].id, teamId],
  );
  return { profileId: rows[0].id as string, authId: auth.id };
}

async function seed(client: PoolClient, { published }: { published: boolean }) {
  const { rows } = await client.query("insert into public.teams (name) values ('State A'), ('State B') returning id");
  const teamId = rows[0].id as string;
  const facilitator = await insertPerson(client, "Facilitator", teamId);
  const teammate = await insertPerson(client, "Teammate", teamId);
  const outsider = await insertPerson(client, "Outsider", rows[1].id as string);
  const { rows: sessionRows } = await client.query(
    `insert into public.training_sessions (team_id, topic, starts_at, ends_at, created_by_profile_id, updated_by_profile_id)
     values ($1, 'Kvíz', now() + interval '1 day', now() + interval '1 day 3 hours', $2, $2) returning id`,
    [teamId, facilitator.profileId],
  );
  const sessionId = sessionRows[0].id as string;
  await client.query(
    `insert into public.training_session_preparations
       (training_session_id, content_json, content_text, published_at, created_by_profile_id, updated_by_profile_id, kind, interactive_html)
     values ($1, '{}'::jsonb, 'shrnutí', $3, $2, $2, 'interactive', '<p>Kvíz</p>')`,
    [sessionId, facilitator.profileId, published ? new Date().toISOString() : null],
  );
  return { sessionId, facilitator, teammate, outsider };
}

const upsertState = (client: PoolClient, sessionId: string, profileId: string, data: object) =>
  client.query(
    `insert into public.training_session_preparation_state (training_session_id, profile_id, data)
     values ($1, $2, $3::jsonb)
     on conflict (training_session_id, profile_id) do update set data = excluded.data`,
    [sessionId, profileId, JSON.stringify(data)],
  );

const readState = (client: PoolClient, sessionId: string) =>
  client.query("select profile_id, data from public.training_session_preparation_state where training_session_id = $1", [
    sessionId,
  ]);

describe("TS preparation state: private per person", () => {
  it("lets a person save and update only their own answers", async () => {
    await withRollback(async (client) => {
      const s = await seed(client, { published: false });
      await asClaims(client, { sub: s.teammate.authId });
      await upsertState(client, s.sessionId, s.teammate.profileId, { "kviz:q1": "a" });
      await upsertState(client, s.sessionId, s.teammate.profileId, { "kviz:q1": "b" });
      const { rows } = await readState(client, s.sessionId);
      expect(rows).toEqual([{ profile_id: s.teammate.profileId, data: { "kviz:q1": "b" } }]);
    });
  });

  it("hides everyone else's answers, including from the facilitator", async () => {
    await withRollback(async (client) => {
      const s = await seed(client, { published: true });
      await asClaims(client, { sub: s.teammate.authId });
      await upsertState(client, s.sessionId, s.teammate.profileId, { secret: "x" });
      await asClaims(client, { sub: s.facilitator.authId });
      expect((await readState(client, s.sessionId)).rows).toEqual([]);
      const { rowCount } = await client.query(
        "delete from public.training_session_preparation_state where training_session_id = $1",
        [s.sessionId],
      );
      expect(rowCount).toBe(0);
    });
  });

  it("refuses writing a row in someone else's name", async () => {
    await withRollback(async (client) => {
      const s = await seed(client, { published: true });
      await asClaims(client, { sub: s.outsider.authId });
      await expect(upsertState(client, s.sessionId, s.teammate.profileId, { a: "1" })).rejects.toThrow(/row-level security/);
    });
  });

  it("lets other teams save answers only once the preparation is published", async () => {
    await withRollback(async (client) => {
      const draft = await seed(client, { published: false });
      await asClaims(client, { sub: draft.outsider.authId });
      await expect(upsertState(client, draft.sessionId, draft.outsider.profileId, { a: "1" })).rejects.toThrow(
        /row-level security/,
      );
    });
    await withRollback(async (client) => {
      const published = await seed(client, { published: true });
      await asClaims(client, { sub: published.outsider.authId });
      await upsertState(client, published.sessionId, published.outsider.profileId, { a: "1" });
      expect((await readState(client, published.sessionId)).rows).toHaveLength(1);
    });
  });

  it("caps the snapshot size", async () => {
    await withRollback(async (client) => {
      const s = await seed(client, { published: true });
      await asClaims(client, { sub: s.teammate.authId });
      // pg_column_size measures the stored (compressed) value, so use incompressible content.
      const random = { a: Array.from({ length: 40_000 }, () => Math.random().toString(36).slice(2, 7)).join("") };
      await expect(upsertState(client, s.sessionId, s.teammate.profileId, random)).rejects.toThrow(/data_size_check/);
    });
  });
});

describe("TS preparation kind", () => {
  it("defaults existing preparations to rich text", async () => {
    await withRollback(async (client) => {
      const s = await seed(client, { published: true });
      const { rows } = await client.query(
        `insert into public.training_sessions (team_id, topic, starts_at, ends_at, created_by_profile_id, updated_by_profile_id)
         select team_id, 'Jiné', starts_at, ends_at, created_by_profile_id, updated_by_profile_id
         from public.training_sessions where id = $1 returning id`,
        [s.sessionId],
      );
      const { rows: prep } = await client.query(
        `insert into public.training_session_preparations
           (training_session_id, content_json, content_text, created_by_profile_id, updated_by_profile_id)
         values ($1, '{}'::jsonb, 'text', $2, $2) returning kind, interactive_html`,
        [rows[0].id, s.facilitator.profileId],
      );
      expect(prep).toEqual([{ kind: "rich", interactive_html: null }]);
    });
  });

  it("requires page code for an interactive preparation", async () => {
    await withRollback(async (client) => {
      const s = await seed(client, { published: true });
      await expect(
        client.query("update public.training_session_preparations set interactive_html = null where training_session_id = $1", [
          s.sessionId,
        ]),
      ).rejects.toThrow(/interactive_html_check/);
    });
  });
});
