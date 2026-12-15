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

test("icons survive cosmetic filter lists that hide .socialMediaIcon", async ({
  page,
}) => {
  // Common blocker lists ship `.socialMediaIcon{display:none !important}`;
  // the visible class must not match it, or the CTA/header icons vanish.
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      const style = document.createElement("style");
      style.textContent = ".socialMediaIcon{display:none !important}";
      document.head.appendChild(style);
    });
  });
  await page.goto("/");
  await expect(page.locator("#divBtns .wpIcon svg")).toBeVisible();
  await expect(page.locator("header .instIcon svg")).toBeVisible();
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

test("opening the options dialog keeps the current scroll position", async ({
  page,
}) => {
  await page.goto("/");
  // The menu mounts asynchronously after the load event; wait for real cards
  // before measuring scroll, otherwise the NodeList is still empty.
  await expect(page.locator("li.divProduct").nth(6)).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    const items = [...document.querySelectorAll("li.divProduct")] as HTMLElement[];
    const target = items[6] ?? items[items.length - 1];
    window.scrollTo(
      0,
      target.getBoundingClientRect().top + window.scrollY - 120
    );
  });
  // Scrolling wakes lazy images and the menu-config fetch may still resolve;
  // both shift layout, so let the page go idle before taking the reference.
  await page.waitForLoadState("networkidle");
  const before = await page.evaluate(() => window.scrollY);
  expect(before).toBeGreaterThan(200);

  // Dispatch the click in-page: Playwright's locator.click() would itself
  // scroll the target into view and mask a jump caused by the dialog.
  await page.evaluate(() => {
    const items = [...document.querySelectorAll("li.divProduct")] as HTMLElement[];
    (items[6] ?? items[items.length - 1]).click();
  });
  const dialog = page.locator("dialog");
  await expect(dialog).toBeVisible();

  const after = await page.evaluate(() => {
    const dlg = document.querySelector("dialog[open]")!;
    const rect = dlg.getBoundingClientRect();
    return {
      scrollY: window.scrollY,
      position: getComputedStyle(dlg).position,
      top: rect.top,
      viewport: window.innerHeight,
    };
  });
  expect(after.scrollY).toBe(before);
  expect(after.position).toBe("fixed");
  expect(after.top).toBeGreaterThanOrEqual(0);
  expect(after.top).toBeLessThan(after.viewport);
});

test("a deep link reopens the product and its variation", async ({ page }) => {
  await page.goto("/?&bolos-caseiros-e-afetivos&Op-M%C3%A9dio");

  const dialog = page.locator("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("h2")).toContainText("Bolos caseiros e afetivos");
  await expect(dialog.locator('input[type="radio"][value="médio"]')).toBeChecked();
  await expect(page).toHaveURL(/bolos-caseiros-e-afetivos/);
});

test("the dialog close icon is gold and sits at the top-right edge", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("menu li", { hasText: "Brownie recheado" }).first().click();
  const dialog = page.locator("dialog");
  await expect(dialog).toBeVisible();

  const geometry = await page.evaluate(() => {
    const dlg = document.querySelector("dialog[open]")!;
    const close = dlg.querySelector(".btn-close")!;
    const d = dlg.getBoundingClientRect();
    const c = close.getBoundingClientRect();
    return {
      icon: getComputedStyle(close).backgroundImage,
      fromTop: c.top - d.top,
      fromRight: d.right - c.right,
    };
  });
  expect(geometry.icon).toContain("%23d4a852");
  expect(geometry.fromTop).toBeLessThan(20);
  expect(geometry.fromRight).toBeLessThan(20);
});

test("the header span has no nudge outside the small-mobile media", async ({
  page,
}) => {
  await page.goto("/");
  const span = page.locator("a.skip-to-content ~ span").first();
  await expect(span).toHaveCount(1);
  await expect(span).toHaveCSS("transform", "none");
});

test("applies the admin snapshot overlay", async ({ page }) => {
  await page.route("**/api/menu-config", route =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        version: 1,
        products: {
          "Cookie Recheado": {
            unavailable: true,
            unavailableText: "Sob encomenda",
            imageOverride: "brownie_generic.webp",
          },
          "Geleias artesanais (Frutas da época)": {
            priceOverrides: {
              "Frutas Vermelhas": "50,00",
              "Pêssego": { pequeno: "46,00", médio: "48,00", grande: "52,00" },
            },
          },
        },
      }),
    })
  );

  await page.goto("/");

  const cookie = page
    .locator("menu li", { hasText: "Cookie Recheado" })
    .first();
  await expect(cookie).toContainText("Sob encomenda");
  await expect(cookie.locator("img")).toHaveAttribute(
    "src",
    /brownie_generic\.webp/
  );

  const geleias = page
    .locator("menu li", { hasText: "Geleias artesanais" })
    .first();
  await expect(geleias).toContainText("52,00");

  await geleias.click();
  const peach = page.locator("dialog .opLi", { hasText: "Pêssego" }).first();
  await expect(peach).toContainText("46,00");
});
