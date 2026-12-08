import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.getByText("Brownie Recheado").first().waitFor();
});

test("radio toggles change option prices and keep one selection", async ({
  page,
}) => {
  await page
    .locator("menu li")
    .filter({ hasText: /bolos caseiros e afetivos/i })
    .first()
    .click();

  const banana = page.locator('dialog [data-option-name="Banana"] .opSpanPrice');
  await expect(banana).toContainText("50,00");

  for (const [size, price] of [
    ["médio", "52,50"],
    ["grande", "55,00"],
    ["pequeno", "50,00"],
  ]) {
    await page.locator(`dialog input[type=radio][value="${size}"]`).click();
    await expect(banana).toContainText(price);
  }

  await expect(page.locator("dialog input[type=radio]:checked")).toHaveCount(1);
});

test("adding and removing an option updates the order total", async ({
  page,
}) => {
  const total = page.locator("#total");
  await expect(total).toHaveText(/R\$\s*0,00/);

  await page
    .locator("menu li")
    .filter({ hasText: /mini brownies \(saquinho\)/i })
    .first()
    .click();

  await page.locator('dialog [aria-label="Adicionar"]').first().click();
  await expect(total).toHaveText(/R\$\s*25,00/);
  await expect(page.locator("#tbodyOrders")).toContainText(/mini brownies/i);

  await page.locator('dialog [aria-label="Remover"]').first().click();
  await expect(total).toHaveText(/R\$\s*0,00/);
});

test("PATCH-2 cakes show fixed size prices without legacy fallback errors", async ({
  page,
}) => {
  const fallbackErrors: string[] = [];
  page.on("console", (msg) => {
    if (
      msg.type() === "error" &&
      /fallback factors|Expected pattern of value/i.test(msg.text())
    )
      fallbackErrors.push(msg.text());
  });

  for (const [card, prices] of [
    [
      /bolo de nozes/i,
      [
        ["pequeno", "45,00"],
        ["médio", "70,00"],
        ["grande", "85,00"],
      ],
    ],
    [
      /bolo de churros/i,
      [
        ["pequeno", "40,00"],
        ["médio", "55,00"],
        ["grande", "70,00"],
      ],
    ],
  ] as const) {
    await page.locator("menu li").filter({ hasText: card }).first().click();
    for (const [size, price] of prices) {
      await page.locator(`dialog input[type=radio][value="${size}"]`).click();
      await expect(page.locator("dialog")).toContainText(price);
    }
    await expect(page.locator("dialog input[type=radio]:checked")).toHaveCount(
      1,
    );
    await page.keyboard.press("Escape");
  }

  expect(fallbackErrors).toEqual([]);
});
