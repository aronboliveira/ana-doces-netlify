import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    sessionStorage.setItem("ana-doces-maintenance-dismissed", "true")
  );
});

test("development emits no telemetry UI, storage, IDs or requests", async ({
  page,
}) => {
  const telemetryRequests: string[] = [];
  page.on("request", request => {
    if (request.url().includes("/api/telemetry"))
      telemetryRequests.push(request.url());
  });
  await page.goto("/");
  await expect(page.locator("menu li.divProduct").first()).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Estatísticas anônimas de uso" })
  ).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Privacidade" })).toHaveCount(0);

  await page.locator("menu li.divProduct").first().click();
  await expect(page.locator("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog")).toHaveCount(0);
  // The product list re-renders after the modal closes and after the config
  // fetch settles; filling before that can hit a detached search input.
  await page.waitForLoadState("networkidle");
  const search = page.locator('input[type="search"]');
  await expect(search).toBeVisible();
  await search.fill("brownie");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

  const storage = await page.evaluate(() => ({
    consent: localStorage.getItem("ana.telemetry.consent.v1"),
    session: sessionStorage.getItem("ana.telemetry.session.v1"),
  }));
  expect(storage).toEqual({ consent: null, session: null });
  expect(telemetryRequests).toEqual([]);
});
