import { describe, expect, it } from "vitest";
import { BETA_FEATURES } from "./feature-access";
import type { AccessProfile } from "./feature-access";
import { HARMONOGRAM_URL, MODULE_HUB_ORDER, NAV_MODULES, getHubModules, getSidebarSections } from "./navigation";

const nonBeta: AccessProfile = { role: "student", beta_access_granted_at: null, beta_cohort: "A" };
const cohortA: AccessProfile = { role: "student", beta_access_granted_at: "2026-01-01T00:00:00Z", beta_cohort: "A" };
const cohortB: AccessProfile = { role: "student", beta_access_granted_at: "2026-01-01T00:00:00Z", beta_cohort: "B" };
const admin: AccessProfile = { role: "admin", beta_access_granted_at: null, beta_cohort: "A" };
const cohortBTuuli: AccessProfile = { ...cohortB, teamName: "Tuuli" };

describe("navigation config", () => {
  it("contains every module with url, icon and Czech description", () => {
    expect(NAV_MODULES.length).toBeGreaterThanOrEqual(10);
    for (const m of NAV_MODULES) {
      expect(m.url).toMatch(m.external ? /^https:\/\// : /^\//);
      expect(m.icon).toBeDefined();
      expect(m.description.length).toBeGreaterThan(10);
    }
  });

  it("has unique urls", () => {
    const urls = NAV_MODULES.map((m) => m.url);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("marks feature-gated modules", () => {
    expect(NAV_MODULES.filter((m) => m.feature).length).toBeGreaterThan(0);
    expect((NAV_MODULES as unknown as { betaOnly?: boolean }[]).some((m) => (m as unknown as { betaOnly?: boolean }).betaOnly)).toBe(false);
  });

  it("pins the feature urls", () => {
    expect(NAV_MODULES.filter((m) => m.feature).map((m) => m.url)).toEqual([
      "/schuzky",
      "/koucovani",
      "/tymova-reflexe",
      "/tymovy-denik",
      "/rocket-model",
      "/tymove-dokumenty",
      "/nastroje-techniky",
      "/osobnostni-testy",
      "/birth-giving",
    ]);
  });

  it("has no betaOnly property and every feature maps to registry", () => {
    for (const m of NAV_MODULES) {
      expect((m as unknown as Record<string, unknown>).betaOnly).toBeUndefined();
      if (m.feature) {
        expect(BETA_FEATURES[m.feature]).toBeDefined();
      }
    }
  });

  it("maps all remaining beta features to cohort B only (reading is public)", () => {
    for (const m of NAV_MODULES.filter((m) => m.feature)) {
      expect(BETA_FEATURES[m.feature!]).toEqual(["B"]);
    }
  });

  it("does not gate reading behind a beta feature", () => {
    const reading = NAV_MODULES.find((m) => m.url === "/cteni/prehled")!;
    expect(reading.feature).toBeUndefined();
  });

  it("maps each url to its expected feature key", () => {
    const map: Record<string, string> = {
      "/schuzky": "customerMeetings",
      "/koucovani": "coaching",
      "/tymova-reflexe": "teamReflection",
      "/tymovy-denik": "teamDiary",
      "/rocket-model": "rocketModel",
      "/tymove-dokumenty": "teamDocuments",
      "/nastroje-techniky": "toolsTechniques",
      "/osobnostni-testy": "personalityTests",
      "/birth-giving": "birthGiving",
    };
    for (const [url, feature] of Object.entries(map)) {
      expect(NAV_MODULES.find((m) => m.url === url)!.feature).toBe(feature);
    }
    for (const m of NAV_MODULES.filter((m) => !m.feature)) {
      expect([
        "/",
        "/reservations",
        HARMONOGRAM_URL,
        "/komunita",
        "/komunitni-kasa",
        "/ts/prehled",
        "/cteni/prehled",
        "/projekty",
        "/cas",
      ]).toContain(m.url);
    }
  });
});

describe("getSidebarSections", () => {
  it("keeps external links out of the main section", () => {
    const sections = getSidebarSections();
    const main = sections.find((s) => s.title === "Společné")!;
    const external = sections.find((s) => s.title === "Externí odkazy")!;

    expect(main.items.some((m) => m.external)).toBe(false);
    expect(external.items.map((m) => m.url)).toEqual([HARMONOGRAM_URL]);
  });

  it("splits in-app modules into shared, individual and team sections", () => {
    const titles = getSidebarSections().map((s) => s.title);
    expect(titles.slice(0, 3)).toEqual(["Společné", "Můj rozvoj", "Můj tým"]);

    const byTitle = (title: string) =>
      getSidebarSections().find((s) => s.title === title)!.items.map((m) => m.url);
    expect(byTitle("Společné")).toContain("/");
    expect(byTitle("Můj rozvoj")).toEqual(expect.arrayContaining(["/cas", "/cteni/prehled"]));
    expect(byTitle("Můj tým")).toEqual(expect.arrayContaining(["/ts/prehled", "/tymovy-denik"]));

    const internalCount = NAV_MODULES.filter((m) => !m.external).length;
    const sectioned = getSidebarSections()
      .slice(0, 3)
      .reduce((n, s) => n + s.items.length, 0);
    expect(sectioned).toBe(internalCount);
  });

  it("puts dev tools in their own trailing section", () => {
    const dev = [
      {
        title: "Mailpit",
        url: "http://127.0.0.1:54324",
        icon: NAV_MODULES[0].icon,
        description: "",
        external: true,
      },
    ];

    expect(getSidebarSections(dev).at(-1)).toEqual({ title: "Dev", tone: "neutral", items: dev });
  });
});

describe("getHubModules", () => {
  it("returns hub cards in visit-frequency order for B cohort (rocket-model is Tuuli-only)", () => {
    expect(getHubModules(cohortB).map((m) => m.url)).toEqual([
      "/cteni/prehled",
      "/projekty",
      "/reservations",
      HARMONOGRAM_URL,
      "/komunitni-kasa",
      "/ts/prehled",
      "/nastroje-techniky",
      "/schuzky",
      "/tymova-reflexe",
      "/tymovy-denik",
      "/cas",
      "/tymove-dokumenty",
      "/koucovani",
      "/birth-giving",
      "/osobnostni-testy",
    ]);
  });

  it("includes rocket-model for team Tuuli", () => {
    const urls = getHubModules(cohortBTuuli).map((m) => m.url);
    expect(urls).toContain("/rocket-model");
    expect(urls.indexOf("/rocket-model")).toBeGreaterThan(urls.indexOf("/tymovy-denik"));
    expect(urls.indexOf("/rocket-model")).toBeLessThan(urls.indexOf("/tymove-dokumenty"));
  });

  it("returns all hub cards for admin regardless of enrollment", () => {
    expect(getHubModules(admin).map((m) => m.url)).toEqual([
      "/cteni/prehled",
      "/projekty",
      "/reservations",
      HARMONOGRAM_URL,
      "/komunitni-kasa",
      "/ts/prehled",
      "/nastroje-techniky",
      "/schuzky",
      "/tymova-reflexe",
      "/tymovy-denik",
      "/cas",
      "/rocket-model",
      "/tymove-dokumenty",
      "/koucovani",
      "/birth-giving",
      "/osobnostni-testy",
    ]);
  });

  it("keeps only non-feature modules (incl. public reading) for non-beta users, preserving hub order", () => {
    expect(getHubModules(null).map((m) => m.url)).toEqual(["/cteni/prehled", "/projekty", "/reservations", HARMONOGRAM_URL, "/komunitni-kasa", "/ts/prehled", "/cas"]);
    expect(getHubModules(nonBeta).map((m) => m.url)).toEqual(["/cteni/prehled", "/projekty", "/reservations", HARMONOGRAM_URL, "/komunitni-kasa", "/ts/prehled", "/cas"]);
    expect(getHubModules(undefined).map((m) => m.url)).toEqual(["/cteni/prehled", "/projekty", "/reservations", HARMONOGRAM_URL, "/komunitni-kasa", "/ts/prehled", "/cas"]);
  });

  it("shows reading plus stable for cohort A", () => {
    expect(getHubModules(cohortA).map((m) => m.url)).toEqual(["/cteni/prehled", "/projekty", "/reservations", HARMONOGRAM_URL, "/komunitni-kasa", "/ts/prehled", "/cas"]);
  });

  it("filters by canAccessFeature via cohort", () => {
    expect(getHubModules(cohortA).some((m) => m.url === "/schuzky")).toBe(false);
    expect(getHubModules(cohortB).some((m) => m.url === "/schuzky")).toBe(true);
    expect(getHubModules(cohortA).some((m) => m.url === "/cteni/prehled")).toBe(true);
  });

  it("places Čas right after Týmový deník and shows it to everyone (released from beta)", () => {
    const urls = getHubModules(cohortB).map((m) => m.url);
    expect(urls.indexOf("/cas")).toBe(urls.indexOf("/tymovy-denik") + 1);
    expect(NAV_MODULES.find((m) => m.url === "/cas")!.feature).toBeUndefined();
    expect(getHubModules(cohortA).some((m) => m.url === "/cas")).toBe(true);
    expect(getHubModules(nonBeta).some((m) => m.url === "/cas")).toBe(true);
    expect(getHubModules(admin).some((m) => m.url === "/cas")).toBe(true);
  });

  it("gates rocket-model by team Tuuli, not cohort", () => {
    expect(getHubModules(cohortB).some((m) => m.url === "/rocket-model")).toBe(false);
    expect(getHubModules(cohortBTuuli).some((m) => m.url === "/rocket-model")).toBe(true);
    expect(getHubModules(admin).some((m) => m.url === "/rocket-model")).toBe(true);
  });

  it("shows komunitni-kasa to everyone (released from beta)", () => {
    expect(getHubModules(cohortA).some((m) => m.url === "/komunitni-kasa")).toBe(true);
    expect(getHubModules(nonBeta).some((m) => m.url === "/komunitni-kasa")).toBe(true);
    expect(getHubModules(cohortB).some((m) => m.url === "/komunitni-kasa")).toBe(true);
    expect(NAV_MODULES.find((m) => m.url === "/komunitni-kasa")!.feature).toBeUndefined();
  });

  it("excludes Dashboard and Komunita (permanent bottom-bar tabs)", () => {
    expect(MODULE_HUB_ORDER).toHaveLength(16);
    expect(MODULE_HUB_ORDER).not.toContain("/");
    expect(MODULE_HUB_ORDER).not.toContain("/komunita");
  });

  // Hub-completeness invariant — a future NAV_MODULES entry must be added to
  // MODULE_HUB_ORDER or this fails, so modules can't silently vanish from the
  // /moduly hub. Only the permanent bottom-bar tabs ("/", "/komunita") are
  // exempt; subroutes like /komunita/profil are regular hub cards.
  it("includes every module route in the hub order exactly once", () => {
    const expected = NAV_MODULES.filter((m) => m.url !== "/" && m.url !== "/komunita")
      .map((m) => m.url)
      .sort();
    expect([...MODULE_HUB_ORDER].sort()).toEqual(expected);
    expect(new Set(MODULE_HUB_ORDER).size).toBe(MODULE_HUB_ORDER.length);
  });

  it("marks exactly the weekly+ modules as featured", () => {
    const featured = getHubModules(cohortB).filter((m) => m.featured);
    expect(featured.map((m) => m.url)).toEqual(["/cteni/prehled", "/reservations", "/nastroje-techniky"]);
  });

  it("supports legacy boolean for backward compatibility", () => {
    expect(getHubModules(true as unknown as AccessProfile).map((m) => m.url)).toEqual([
      "/cteni/prehled",
      "/projekty",
      "/reservations",
      HARMONOGRAM_URL,
      "/komunitni-kasa",
      "/ts/prehled",
      "/nastroje-techniky",
      "/schuzky",
      "/tymova-reflexe",
      "/tymovy-denik",
      "/cas",
      "/rocket-model",
      "/tymove-dokumenty",
      "/koucovani",
      "/birth-giving",
      "/osobnostni-testy",
    ]);
    expect(getHubModules(false as unknown as AccessProfile).map((m) => m.url)).toEqual(["/cteni/prehled", "/projekty", "/reservations", HARMONOGRAM_URL, "/komunitni-kasa", "/ts/prehled", "/cas"]);
  });
});
