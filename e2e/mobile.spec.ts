import { expect, test, type Page } from "@playwright/test";

test.use({
  viewport: { width: 375, height: 667 },
  hasTouch: true,
  isMobile: true,
});

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    sessionStorage.setItem("ana-doces-maintenance-dismissed", "true"),
  );
});

const HINT = "Toque ou clique nos cartões para acessar as opções!";

async function flick(
  page: Page,
  direction: "left" | "right" | "vertical",
  pauseMs = 0,
) {
  await page.goto("/");
  const product = page.locator("menu li.divProduct").first();
  await expect(product).toBeVisible();
  const box = (await product.boundingBox())!;
  const y = box.y + Math.min(box.height / 2, 80);
  const startX = direction === "right" ? box.x + 25 : box.x + box.width - 25;
  const endX = direction === "right" ? box.x + box.width - 25 : box.x + 25;
  await page.evaluate(
    async ([fromX, toX, fromY, toY, pause, dir]) => {
      const li = document.querySelector("menu li.divProduct")!;
      const touch = (x: number, y: number) =>
        new Touch({ identifier: 1, target: li, clientX: x, clientY: y });
      li.dispatchEvent(
        new TouchEvent("touchstart", {
          touches: [touch(fromX, fromY)],
          changedTouches: [touch(fromX, fromY)],
          bubbles: true,
          cancelable: true,
        }),
      );
      if (pause) await new Promise((resolve) => setTimeout(resolve, pause));
      li.dispatchEvent(
        new TouchEvent("touchend", {
          touches: [],
          changedTouches: [
            touch(
              dir === "vertical" ? fromX : toX,
              dir === "vertical" ? toY : fromY,
            ),
          ],
          bubbles: true,
          cancelable: true,
        }),
      );
    },
    [startX, endX, y, y + 140, pauseMs, direction] as const,
  );
}

test("a quick right-to-left swipe opens the options dialog", async ({
  page,
}) => {
  await flick(page, "left");
  const dialog = page.locator("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("h2")).toBeVisible();
});

test("a slow swipe or the wrong direction does not open it", async ({
  page,
}) => {
  await flick(page, "right");
  await expect(page.locator("dialog")).toHaveCount(0);

  await flick(page, "vertical");
  await expect(page.locator("dialog")).toHaveCount(0);

  await flick(page, "left", 700);
  await expect(page.locator("dialog")).toHaveCount(0);
});

test("the header's span sibling is nudged only on small screens", async ({
  page,
}) => {
  await page.goto("/");
  const span = page.locator("a.skip-to-content ~ span").first();
  await expect(span).toHaveCount(1);
  const transform = await span.evaluate((el) => {
    const matrix = new DOMMatrixReadOnly(getComputedStyle(el).transform);
    return { ty: matrix.m42, height: el.getBoundingClientRect().height };
  });
  expect(transform.ty).toBeGreaterThan(0);
  expect(transform.ty).toBeCloseTo(transform.height * 0.275, 1);
});

test("the touch hint shrinks by itself after five seconds", async ({
  page,
}) => {
  await page.goto("/");
  const hint = page.getByText(HINT);
  await expect(hint).toBeVisible();
  await expect(hint).toBeHidden({ timeout: 8000 });
});

test("the touch hint shrinks when the user clicks it", async ({ page }) => {
  await page.goto("/");
  const hint = page.getByText(HINT);
  await hint.click();
  await expect(hint).toBeHidden({ timeout: 2000 });
});
