import { describe, expect, it } from "vitest";
import type { PoolClient } from "pg";

import { insertAuthUser } from "@/tests/setup/factories";
import { asClaims } from "@/tests/setup/rls";
import { withRollback } from "@/tests/setup/tx";

interface Member {
  profileId: string;
  authId: string;
}

async function insertMember(client: PoolClient, name: string, teamId: string): Promise<Member> {
  const auth = await insertAuthUser(client);
  const { rows: userRows } = await client.query(
    "update public.users set verified_work_email = google_email, verified_work_email_at = now() where auth_user_id = $1 returning id",
    [auth.id],
  );
  const { rows } = await client.query(
    `insert into public.profiles (name, work_email, user_id, team_id, role)
     values ($1, $2, $3, $4, 'student') returning id`,
    [name, `cross-${name.toLowerCase()}-${auth.id.slice(0, 8)}@studenti.czu.cz`, userRows[0].id, teamId],
  );
  return { profileId: rows[0].id as string, authId: auth.id };
}

/** Host team with a finished TS; `cross` joined it as a guest, `other` did not. */
async function seed(client: PoolClient) {
  const { rows: teams } = await client.query(
    "insert into public.teams (name) values ('Cross Host'), ('Cross Guests') returning id",
  );
  const host = await insertMember(client, "Host", teams[0].id);
  const cross = await insertMember(client, "Cross", teams[1].id);
  const other = await insertMember(client, "Other", teams[1].id);

  const { rows: sessions } = await client.query(
    `insert into public.training_sessions
       (team_id, topic, starts_at, ends_at, guest_capacity, created_by_profile_id, updated_by_profile_id)
     values ($1, 'Jaká je naše vize', now() - interval '1 day', now() - interval '20 hours', 5, $2, $2)
     returning id`,
    [teams[0].id, host.profileId],
  );
  const sessionId = sessions[0].id as string;
  await client.query(
    "insert into public.training_session_guests (training_session_id, profile_id) values ($1, $2)",
    [sessionId, cross.profileId],
  );
  return { host, cross, other, sessionId };
}

async function saveReflection(client: PoolClient, profileId: string, sessionId: string): Promise<string> {
  const { rows } = await client.query(
    `insert into public.crossfertilizations (profile_id, training_session_id, takeaway)
     values ($1, $2, 'Nová metoda pro velký dialog') returning id`,
    [profileId, sessionId],
  );
  return rows[0].id as string;
}

describe("crossfertilizations", () => {
  it("lets a cross save a reflection on a TS they joined and keeps it private", async () => {
    await withRollback(async (client) => {
      const s = await seed(client);

      await asClaims(client, { sub: s.cross.authId });
      await saveReflection(client, s.cross.profileId, s.sessionId);
      const { rows: own } = await client.query("select takeaway, kind from public.crossfertilizations");
      expect(own).toEqual([{ takeaway: "Nová metoda pro velký dialog", kind: "training_session" }]);

      await asClaims(client, { sub: s.other.authId });
      const { rows: foreign } = await client.query("select id from public.crossfertilizations");
      expect(foreign).toEqual([]);
    });
  });

  it("rejects a reflection on a TS the student did not join", async () => {
    await withRollback(async (client) => {
      const s = await seed(client);

      await asClaims(client, { sub: s.other.authId });
      await expect(saveReflection(client, s.other.profileId, s.sessionId)).rejects.toThrow(
        /crossfertilizations_guest_fkey/,
      );
    });
  });

  it("deletes the reflection when the student leaves the TS", async () => {
    await withRollback(async (client) => {
      const s = await seed(client);
      const id = await saveReflection(client, s.cross.profileId, s.sessionId);

      await client.query(
        "delete from public.training_session_guests where training_session_id = $1 and profile_id = $2",
        [s.sessionId, s.cross.profileId],
      );

      const { rows } = await client.query("select id from public.crossfertilizations where id = $1", [id]);
      expect(rows).toEqual([]);
    });
  });

  it("stores a manual cross and requires its date", async () => {
    await withRollback(async (client) => {
      const s = await seed(client);
      await asClaims(client, { sub: s.cross.authId });

      const { rows } = await client.query(
        `insert into public.crossfertilizations (profile_id, kind, host_team, starts_at, topic)
         values ($1, 'tap_spirit', 'Komunita', now() - interval '3 days', 'Inovace') returning kind`,
        [s.cross.profileId],
      );
      expect(rows[0].kind).toBe("tap_spirit");

      await expect(
        client.query(
          "insert into public.crossfertilizations (profile_id, kind, topic) values ($1, 'other', 'Bez data')",
          [s.cross.profileId],
        ),
      ).rejects.toThrow(/crossfertilizations_manual_has_date/);
    });
  });

  it("does not let a student write or change someone else's crosses", async () => {
    await withRollback(async (client) => {
      const s = await seed(client);
      const id = await saveReflection(client, s.cross.profileId, s.sessionId);

      await asClaims(client, { sub: s.other.authId });
      const updated = await client.query("update public.crossfertilizations set takeaway = 'x' where id = $1", [id]);
      expect(updated.rowCount).toBe(0);

      await expect(
        client.query(
          "insert into public.crossfertilizations (profile_id, starts_at, topic) values ($1, now(), 'Cizí')",
          [s.cross.profileId],
        ),
      ).rejects.toThrow(/row-level security/);
    });
  });
});
