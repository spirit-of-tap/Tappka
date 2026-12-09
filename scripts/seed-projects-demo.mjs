// Idempotent LOCAL demo data for Projekty: example projects across teams, members with roles
// and shares, and gallery photos (Unsplash photos served by Lorem Picsum, https://picsum.photos,
// free to use under the Unsplash licence).
//
//   node scripts/seed-projects-demo.mjs           # add / complete the demo projects
//   node scripts/seed-projects-demo.mjs --remove  # delete them again (rows + photo files)
//
// Refuses to run against anything but a local Supabase stack. Demo projects use fixed ids, so
// re-running never duplicates them; a project whose name is already taken is skipped.

import { createClient } from "@supabase/supabase-js";
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const IMAGES_BUCKET = "images";
const PHOTO_WIDTH = 1600;
const PHOTO_HEIGHT = 1067;
const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);

/** Fixed ids: `--remove` and re-runs find exactly these. */
const DEMO_PROJECTS = [
  {
    id: "0de0a000-0000-4000-8000-000000000001",
    name: "Kafe na kolech",
    description:
      "Mobilní kavárna na nákladním kole. Jezdíme na festivaly, farmářské trhy a firemní akce a vaříme výběrovou kávu od malých pražíren.",
    website_url: "https://kafenakolech.cz",
    instagram_url: "https://instagram.com/kafenakolech",
    started_on: "2025-04-01",
    revenue_czk: 312000,
    photos: [431, 1060, 766, 425, 63],
    roles: [
      ["Vedení projektu", "Plánuje akce, vyjednává s pořadateli festivalů a hlídá rozpočet."],
      ["Baristika a nákup", "Vybírá pražírny, školí baristy a stará se o kvalitu kávy."],
      ["Marketing", "Sociální sítě, fotky z akcí a spolupráce s influencery."],
      ["Logistika", "Kolo, vybavení, doprava na akce a skladové zásoby."],
    ],
  },
  {
    id: "0de0a000-0000-4000-8000-000000000002",
    name: "Pražská bedýnka",
    description:
      "Týdenní bedýnky sezónní zeleniny a ovoce od farmářů ze Středočeského kraje, s rozvozem po Praze 6 a výdejem na kampusu ČZU.",
    website_url: "https://prazskabedynka.cz",
    facebook_url: "https://facebook.com/prazskabedynka",
    started_on: "2025-09-15",
    revenue_czk: 186500,
    photos: [292, 1080, 488, 674, 75],
    roles: [
      ["Vztahy s farmáři", "Domlouvá dodávky, ceny a sezónní nabídku s pěti farmami."],
      ["Objednávky a e-shop", "Spravuje e-shop, předplatné a komunikaci se zákazníky."],
      ["Rozvoz", "Plánuje trasy a organizuje výdej na kampusu."],
    ],
  },
  {
    id: "0de0a000-0000-4000-8000-000000000003",
    name: "Retro šatník",
    description:
      "Pop-up second-hand s vintage oblečením a doplňky. Každý měsíc jeden víkendový bazar na kampusu a prodej přes Instagram.",
    instagram_url: "https://instagram.com/retrosatnik",
    tiktok_url: "https://tiktok.com/@retrosatnik",
    started_on: "2026-02-01",
    revenue_czk: 74300,
    photos: [535, 26, 250, 435],
    roles: [
      ["Nákup a výběr kusů", "Vybírá oblečení z výkupů a od dárců, určuje ceny."],
      ["Instagram a prodej online", "Fotí kolekce, píše popisky a vyřizuje objednávky."],
      ["Pop-up akce", "Zajišťuje prostor, stojany a průběh víkendových bazarů."],
    ],
  },
  {
    id: "0de0a000-0000-4000-8000-000000000004",
    name: "Podcast Na startu",
    description:
      "Podcast o prvních krocích v podnikání. Každé dva týdny rozhovor s founderem nebo founderkou z české startupové scény.",
    website_url: "https://nastartu.cz",
    linkedin_url: "https://linkedin.com/company/podcast-na-startu",
    started_on: "2025-11-01",
    revenue_czk: 48000,
    photos: [180, 0, 366, 3],
    roles: [
      ["Moderace", "Připravuje otázky a vede rozhovory."],
      ["Produkce a střih", "Nahrává, stříhá a publikuje epizody."],
      ["Partnerství", "Shání sponzory epizod a domlouvá hosty."],
    ],
  },
  {
    id: "0de0a000-0000-4000-8000-000000000005",
    name: "Čajovna Lístek",
    description:
      "Malá čajovna v suterénu koleje. Sypané čaje, domácí limonády a večery s deskovkami. Provoz zajišťuje tým studujících.",
    instagram_url: "https://instagram.com/cajovnalistek",
    started_on: "2024-10-01",
    ended_on: "2026-06-30",
    revenue_czk: 421800,
    photos: [225, 326, 312, 691],
    roles: [
      ["Provozní", "Směny, nákup surovin a hygiena provozu."],
      ["Finance", "Pokladna, měsíční uzávěrky a podklady pro účetnictví."],
      ["Akce a komunita", "Deskovkové večery, koncerty a spolupráce s kolejí."],
      ["Obsluha", "Směny za barem a péče o hosty."],
    ],
  },
  {
    id: "0de0a000-0000-4000-8000-000000000006",
    name: "Tiimi Hackathon 2026",
    description:
      "Víkendový hackathon pro studující ČZU a partnerské firmy. 24 hodin, 12 týmů, zadání z oblasti zemědělství a udržitelnosti.",
    website_url: "https://hackathon.tiimi.cz",
    started_on: "2026-03-14",
    ended_on: "2026-03-15",
    revenue_czk: 95000,
    photos: [192, 60, 2, 48],
    roles: [
      ["Hlavní organizace", "Celkový plán, rozpočet a tým dobrovolníků."],
      ["Partneři", "Oslovení firem, smlouvy a zadání úloh."],
      ["Program a porota", "Mentoři, porota a průběh soutěže."],
    ],
  },
  {
    id: "0de0a000-0000-4000-8000-000000000007",
    name: "Venku s Tiimi",
    description:
      "Víkendové výlety a teambuildingy do přírody pro firmy a studentské spolky. Plánujeme trasy, ubytování i program.",
    website_url: "https://venkustiimi.cz",
    instagram_url: "https://instagram.com/venkustiimi",
    started_on: "2026-05-01",
    revenue_czk: 128400,
    photos: [434, 1015, 902, 197],
    roles: [
      ["Obchod", "Poptávky firem, nabídky a smlouvy."],
      ["Průvodcovství", "Trasy, bezpečnost a vedení skupin."],
      ["Program", "Teambuildingové aktivity a reflexe s klienty."],
    ],
  },
];

function loadEnv() {
  let serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  let supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if ((!serviceKey || !supabaseUrl) && existsSync(resolve(".env.local"))) {
    for (const line of readFileSync(resolve(".env.local"), "utf-8").split("\n")) {
      const match = line.match(/^([^=#]+)=(.*)$/);
      if (!match) continue;
      const key = match[1].trim();
      const value = match[2].trim().replace(/^['"](.*)['"]$/, "$1");
      if (key === "SUPABASE_SERVICE_ROLE_KEY") serviceKey ??= value;
      if (key === "NEXT_PUBLIC_SUPABASE_URL") supabaseUrl ??= value;
    }
  }
  if (!serviceKey) {
    const status = execSync("pnpm supabase status -o env", { encoding: "utf-8" });
    serviceKey = status.match(/^SERVICE_ROLE_KEY="(.+)"$/m)?.[1];
    supabaseUrl ??= status.match(/^API_URL="(.+)"$/m)?.[1];
  }
  supabaseUrl ??= "http://127.0.0.1:54321";

  if (!LOCAL_HOSTS.has(new URL(supabaseUrl).hostname)) {
    console.error(`Refusing to seed demo projects into ${supabaseUrl}: local Supabase only.`);
    process.exit(1);
  }
  if (!serviceKey) {
    console.error("No service role key found. Is the local Supabase stack running?");
    process.exit(1);
  }
  return { supabaseUrl, serviceKey };
}

const { supabaseUrl, serviceKey } = loadEnv();
const sb = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

function must(result, what) {
  if (result.error) throw new Error(`${what}: ${result.error.message}`);
  return result.data;
}

async function remove() {
  const ids = DEMO_PROJECTS.map((project) => project.id);
  const images = must(await sb.from("project_images").select("storage_key").in("project_id", ids), "list photos");
  if (images.length > 0) {
    must(await sb.storage.from(IMAGES_BUCKET).remove(images.map((image) => image.storage_key)), "remove photo files");
  }
  const deleted = must(await sb.from("projects").delete().in("id", ids).select("name"), "delete projects");
  console.log(`Removed ${deleted.length} demo projects and ${images.length} photos.`);
}

/** Students and mentors with access, grouped by team, in a stable order. */
async function loadPeopleByTeam() {
  const people = must(
    await sb
      .from("profiles")
      .select("id, name, team_id, role")
      .is("access_removed_at", null)
      .not("team_id", "is", null)
      .in("role", ["student", "mentor", "admin"])
      .order("id"),
    "load profiles",
  );
  const byTeam = new Map();
  for (const person of people) {
    if (!byTeam.has(person.team_id)) byTeam.set(person.team_id, []);
    byTeam.get(person.team_id).push(person);
  }
  return byTeam;
}

async function downloadPhoto(photoId) {
  const response = await fetch(`https://picsum.photos/id/${photoId}/${PHOTO_WIDTH}/${PHOTO_HEIGHT}.jpg`);
  if (!response.ok) throw new Error(`Photo ${photoId}: HTTP ${response.status}`);
  const type = response.headers.get("content-type") ?? "";
  if (!type.startsWith("image/jpeg")) throw new Error(`Photo ${photoId}: unexpected ${type}`);
  return new Uint8Array(await response.arrayBuffer());
}

async function seedPhotos(project, creatorId) {
  const existing = must(await sb.from("project_images").select("id").eq("project_id", project.id), "count photos");
  if (existing.length > 0) return 0;

  let added = 0;
  for (const [index, photoId] of project.photos.entries()) {
    const key = `project-image/${project.id}/demo-${String(index + 1).padStart(2, "0")}-picsum-${photoId}.jpg`;
    const bytes = await downloadPhoto(photoId);
    must(
      await sb.storage.from(IMAGES_BUCKET).upload(key, bytes, { contentType: "image/jpeg", upsert: true }),
      `upload photo ${photoId}`,
    );
    must(
      await sb.from("project_images").insert({
        project_id: project.id,
        storage_key: key,
        width: PHOTO_WIDTH,
        height: PHOTO_HEIGHT,
        created_by_profile_id: creatorId,
        // Keep the listed order (the first photo is the cover).
        created_at: new Date(Date.UTC(2026, 0, 1, 12, 0, index)).toISOString(),
      }),
      `save photo ${photoId}`,
    );
    added += 1;
  }
  return added;
}

async function seed() {
  const teams = must(await sb.from("teams").select("id, name").is("removed_at", null).order("name"), "load teams");
  const peopleByTeam = await loadPeopleByTeam();
  const teamsWithPeople = teams.filter((team) => (peopleByTeam.get(team.id) ?? []).length >= 2);
  if (teamsWithPeople.length === 0) throw new Error("No team with at least two people in the local DB.");

  for (const [index, project] of DEMO_PROJECTS.entries()) {
    const team = teamsWithPeople[index % teamsWithPeople.length];
    const crossTeam = teamsWithPeople[(index + 1) % teamsWithPeople.length];
    const own = peopleByTeam.get(team.id);
    // Mostly the accounting team, plus one person from another team (crossprojekt).
    const members = [
      ...own.slice(index % own.length).concat(own).slice(0, project.roles.length - 1),
      ...(crossTeam.id === team.id ? [] : peopleByTeam.get(crossTeam.id).slice(index % 2, index % 2 + 1)),
    ]
      .filter((person, position, all) => all.findIndex((other) => other.id === person.id) === position)
      .slice(0, project.roles.length);
    const creatorId = members[0].id;

    const taken = must(
      await sb.from("projects").select("id").ilike("name", project.name).neq("id", project.id).maybeSingle(),
      "check name",
    );
    if (taken) {
      console.log(`- ${project.name}: name already used by another project, skipped`);
      continue;
    }

    const { photos: _photos, roles: _roles, ...columns } = project;
    must(
      await sb.from("projects").upsert({
        ...columns,
        accounting_team_id: team.id,
        created_by_profile_id: creatorId,
        updated_by_profile_id: creatorId,
      }),
      `save ${project.name}`,
    );

    const shareEach = Math.floor(100 / members.length);
    for (const [position, person] of members.entries()) {
      const [role, roleDescription] = project.roles[position];
      const key = { project_id: project.id, profile_id: person.id };
      must(
        await sb.from("project_members").upsert({ ...key, role, role_description: roleDescription }),
        `member ${person.name}`,
      );
      must(
        await sb.from("project_member_shares").upsert({
          ...key,
          share_percent: shareEach,
          share_czk: Math.round(((project.revenue_czk ?? 0) * shareEach) / 100),
        }),
        `share ${person.name}`,
      );
    }

    const photos = await seedPhotos(project, creatorId);
    console.log(
      `- ${project.name}: ${team.name}, ${members.length} lidí${photos > 0 ? `, ${photos} fotek` : ""}`,
    );
  }
}

const run = process.argv.includes("--remove") ? remove : seed;
run().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
