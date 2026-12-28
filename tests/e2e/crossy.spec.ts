import { expect, test } from "@playwright/test";

import {
  cleanupTestData,
  createTestTeam,
  getSetupSessionCookie,
  grantBetaAccess,
  seedGuest,
  seedTrainingSession,
  setAuthCookie,
} from "./fixtures/auth";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

test.describe("crossy", () => {
  test.describe.configure({ mode: "serial" });

  let cookieValue: string;
  let pastTopic: string;
  let futureTopic: string;

  test.beforeAll(async () => {
    const hostTeam = await createTestTeam(2, `E2E Crossy host ${Date.now()}`);
    const host = await getSetupSessionCookie(hostTeam);
    const guestTeam = await createTestTeam(2, `E2E Crossy guest ${Date.now()}`);
    const guest = await getSetupSessionCookie(guestTeam);
    await grantBetaAccess(guest.profileId);
    cookieValue = guest.cookie;

    const pastStart = Date.now() - 2 * DAY_MS;
    const past = await seedTrainingSession(hostTeam, host.profileId, {
      startsAt: new Date(pastStart).toISOString(),
      endsAt: new Date(pastStart + 2 * HOUR_MS).toISOString(),
      topic: `E2E cross proběhlá ${Date.now()}`,
    });
    const futureStart = Date.now() + 2 * DAY_MS;
    const future = await seedTrainingSession(hostTeam, host.profileId, {
      startsAt: new Date(futureStart).toISOString(),
      endsAt: new Date(futureStart + 2 * HOUR_MS).toISOString(),
      topic: `E2E cross budoucí ${Date.now()}`,
    });
    await seedGuest(past.sessionId, guest.profileId);
    await seedGuest(future.sessionId, guest.profileId);
    pastTopic = past.topic;
    futureTopic = future.topic;
  });

  test.beforeEach(async ({ context }) => {
    await setAuthCookie(context, cookieValue);
  });

  test.afterAll(async () => {
    await cleanupTestData();
  });

  test("a finished TS the student joined shows up on its own, a future one does not", async ({ page }) => {
    await page.goto("/crossy");
    await expect(page.getByRole("heading", { name: "Crossfertilizace" })).toBeVisible();
    await expect(page.getByText(pastTopic)).toBeVisible();
    await expect(page.getByText("Doplň reflexi")).toBeVisible();
    await expect(page.getByText(futureTopic)).toHaveCount(0);
  });

  test("filling the reflection of a TS cross persists after reload", async ({ page }) => {
    const takeaway = `E2E odnesl:a ${Date.now()}`;
    await page.goto("/crossy");
    await page.getByRole("button", { name: "Další akce" }).first().click();
    await page.getByRole("menuitem", { name: "Doplnit" }).click();
    const dialog = page.getByRole("dialog", { name: "Reflexe crossu" });
    await dialog.getByLabel("Co jsem si odnesl:a").fill(takeaway);
    await dialog.getByLabel("Propojení s Learning Contractem").fill("Komunikace v týmu");
    await dialog.getByRole("button", { name: "Uložit" }).click();
    await expect(dialog).toHaveCount(0);

    await page.reload();
    await expect(page.getByText(pastTopic)).toBeVisible();
    await expect(page.getByText("Doplň reflexi")).toHaveCount(0);
  });

  test("a manual cross can be added and deleted", async ({ page }) => {
    const topic = `E2E ruční cross ${Date.now()}`;
    await page.goto("/crossy");
    await page.getByRole("button", { name: "Přidat cross" }).first().click();
    const dialog = page.getByRole("dialog", { name: "Nový cross" });
    await dialog.getByLabel("Tým").fill("TAP komunita");
    await dialog.getByLabel("Datum a začátek *").fill("2026-11-10T09:00");
    await dialog.getByLabel("Téma *").fill(topic);
    await dialog.getByRole("button", { name: "Přidat cross" }).click();
    await expect(dialog).toHaveCount(0);

    await page.reload();
    await expect(page.getByText(topic)).toBeVisible();

    const row = page.locator("li, article, div").filter({ hasText: topic }).filter({ has: page.getByRole("button", { name: "Další akce" }) }).last();
    await row.getByRole("button", { name: "Další akce" }).click();
    await page.getByRole("menuitem", { name: "Smazat" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Smazat" }).click();
    await expect(page.getByText(topic)).toHaveCount(0);
  });
});
