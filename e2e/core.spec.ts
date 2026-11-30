import { expect, test } from "@playwright/test";

// Keep these to core user flows only: load the menu, search it, open options.
// The maintenance modal is dismissed up front so it never blocks the page.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    sessionStorage.setItem("ana-doces-maintenance-dismissed", "true")
  );
});

test("renders the live catalog", async ({ page }) => {
  await page.goto("/");
  const brownie = page.locator("menu li", { hasText: "Brownie recheado" }).first();
  await expect(brownie).toBeVisible();
  await expect(brownie).toContainText("14,00");
});

test("search filters the product list", async ({ page }) => {
  await page.goto("/");
  const input = page.locator('input[type="search"]');
  await expect(input).toBeVisible();
  await input.fill("cookie");
  await expect(
    page.locator("menu li", { hasText: "Cookie recheado" }).first()
  ).toBeVisible();
  await expect(
    page.locator("menu li", { hasText: "Tabuleiro de Brownie Gourmet" }).first()
  ).toBeHidden();
});

test("opens and closes the options dialog", async ({ page }) => {
  await page.goto("/");
  const product = page.locator("menu li", { hasText: "Cookie Recheado" }).first();
  await product.click();
  await expect(page.locator("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog")).toHaveCount(0);
});
