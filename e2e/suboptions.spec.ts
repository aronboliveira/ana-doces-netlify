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
  await expect(page.locator("dialog .opLi").first()).toBeVisible();
  await page.waitForLoadState("networkidle");
  await expect(banana).toContainText("35,00");

  for (const [size, price] of [
    ["médio", "45,00"],
    ["grande", "55,00"],
    ["pequeno", "35,00"],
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
  await expect(total).toHaveText(/R\$\s*28,00/);
  await expect(page.locator("#tbodyOrders")).toContainText(/mini brownies/i);

  await page.locator('dialog [aria-label="Remover"]').first().click();
  await expect(total).toHaveText(/R\$\s*0,00/);
});

test("PATCH-2 cakes are size options of Bolos caseiros e afetivos", async ({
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

  // No standalone cards for the new cakes.
  await expect(page.locator("menu li").filter({ hasText: /bolo de nozes/i })).toHaveCount(0);
  await expect(page.locator("menu li").filter({ hasText: /bolo de churros/i })).toHaveCount(0);

  await page
    .locator("menu li")
    .filter({ hasText: /bolos caseiros e afetivos/i })
    .first()
    .click();

  // Wait for the dialog to actually open before counting size-filtered rows.
  await expect(page.locator("dialog .opLi").first()).toBeVisible();

  for (const [flavor, prices] of [
    [
      "Bolo de Nozes com cobertura (Mousse de Doce de Leite ou Mousse de Nozes)",
      [
        ["pequeno", "45,00"],
        ["médio", "70,00"],
        ["grande", "85,00"],
      ],
    ],
    [
      "Bolo de Churros com Cobertura de Mousse de Doce de Leite",
      [
        ["pequeno", "40,00"],
        ["médio", "55,00"],
        ["grande", "70,00"],
      ],
    ],
  ] as const) {
    const priceCell = page.locator(
      `dialog .opLi[data-option-name="${flavor}"]:visible .opSpanPrice`,
    );
    await expect(priceCell).toHaveCount(1);
    for (const [size, price] of prices) {
      await page.locator(`dialog input[type=radio][value="${size}"]`).click();
      await expect(priceCell).toHaveText(`R$ ${price}`);
    }
  }

  const churros = page
    .locator('dialog .opLi[data-option-name="Bolo de Churros com Cobertura de Mousse de Doce de Leite"]:visible')
    .first();
  await expect(churros.locator(".opSpanName")).toHaveText(
    "Bolo de Churros com Cobertura de Mousse de Doce de Leite",
  );
  await expect(churros.locator(".opSpanDesc")).toContainText(
    "Delicioso bolo de massa leve",
  );
  const nozes = page
    .locator('dialog .opLi[data-option-name="Bolo de Nozes com cobertura (Mousse de Doce de Leite ou Mousse de Nozes)"]:visible')
    .first();
  await expect(nozes.locator(".opSpanDesc")).toContainText(
    "Equilíbrio sofisticado",
  );

  await expect(page.locator("dialog input[type=radio]:checked")).toHaveCount(1);
  expect(fallbackErrors).toEqual([]);
});

test("the same cake flavor in two sizes creates separate order rows", async ({
  page,
}) => {
  const total = page.locator("#total");
  await expect(total).toHaveText(/R\$\s*0,00/);

  await page
    .locator("menu li")
    .filter({ hasText: /bolos caseiros e afetivos/i })
    .first()
    .click();

  // Both rows share the same visible label after TEXT PATCH-4, so the order
  // table must key them by option id + size, not by the label alone.
  const flavor = "Bolo de Churros com Cobertura de Mousse de Doce de Leite";
  const row = page.locator(`dialog .opLi[data-option-name="${flavor}"]:visible`);

  await page.locator('dialog input[type=radio][value="pequeno"]').click();
  await expect(row).toHaveCount(1);
  await row.locator('[aria-label="Adicionar"]').click();
  await expect(total).toHaveText(/R\$\s*40,00/);

  await page.locator('dialog input[type=radio][value="grande"]').click();
  await expect(row).toHaveCount(1);
  await row.locator('[aria-label="Adicionar"]').click();
  await expect(total).toHaveText(/R\$\s*110,00/);

  const orderRows = page.locator("#tbodyOrders tr", { hasText: /churros/i });
  await expect(orderRows).toHaveCount(2);
  await expect(page.locator("#tbodyOrders")).toContainText(/pequeno/i);
  await expect(page.locator("#tbodyOrders")).toContainText(/grande/i);
});

test("PATCH-5.1 hides the small festivo Red Velvet and applies +40%/+80%", async ({
  page,
}) => {
  await page
    .locator("menu li")
    .filter({ hasText: /bolos festivos/i })
    .first()
    .click();

  const velvetLabel = "Red Velvet com Mousse de Chocolate Branco e Morango";
  const small = page.locator(
    `dialog .opLi[data-option-name="${velvetLabel}"][data-size="pequeno"]`,
  );
  const medium = page.locator(
    `dialog .opLi[data-option-name="${velvetLabel}"][data-size="médio"]:visible`,
  );
  await expect(small).toBeHidden();
  await expect(small.locator('button[aria-label="Adicionar"]')).toBeDisabled();

  await page.locator('dialog input[type=radio][value="médio"]').click();
  await expect(medium).toBeVisible();
  await expect(medium.locator(".opSpanPrice")).toHaveText("R$ 100,00");
  await expect(medium.locator('button[aria-label="Adicionar"]')).toBeEnabled();

  const granulado = page.locator(
    'dialog .opLi[data-option-name="Brigadeiro Granulado"]:visible .opSpanPrice',
  );
  await expect(granulado).toHaveText("R$ 168,00");
  await page.locator('dialog input[type=radio][value="grande"]').click();
  await expect(granulado).toHaveText("R$ 216,00");

  await page.locator('dialog input[type=radio][value="pequeno"]').click();
  await expect(granulado).toHaveText("R$ 120,00");
  await expect(small).toBeHidden();
});

test("PATCH-5.1 adds the plain cookie and the three new fillings", async ({
  page,
}) => {
  // CI runners are slower; two dialogs plus the lazy chunks can exceed 30s.
  test.setTimeout(60_000);
  const plain = page
    .locator("menu li")
    .filter({ hasText: /cookie sem recheio/i })
    .first();
  await expect(plain).toContainText("12,00");
  await plain.click();
  const plainNames = page.locator("dialog .opLi .opSpanName");
  await expect(page.locator("dialog")).toBeVisible();
  await expect(plainNames).toHaveCount(1);
  await expect(plainNames.first()).toHaveText("Brown Butter");
  await page.locator("dialog button.btn-close").click();
  await expect(page.locator("dialog")).toHaveCount(0);
  // Let the post-close re-render settle before opening the next product.
  await page.waitForLoadState("networkidle");

  await page
    .locator("menu li")
    .filter({ hasText: /cookie recheado/i })
    .first()
    .click();
  await expect(page.locator("dialog .opLi").first()).toBeVisible();
  for (const name of ["Dubai", "Limão Siciliano", "Churros"]) {
    const row = page.locator(
      `dialog .opLi[data-option-name="${name}"] .opSpanPrice`,
    );
    await expect(row).toHaveText("R$ 14,00");
  }
});

test("mini cookies expose only the two PATCH-4 options", async ({ page }) => {
  await page
    .locator("menu li")
    .filter({ hasText: /mini cookies \(frasco personalizado\)/i })
    .first()
    .click();

  const names = page.locator("dialog .opLi .opSpanName");
  await expect(names).toHaveCount(2);
  await expect(names.nth(0)).toHaveText("Baunilha com Gotas de Chocolate");
  await expect(names.nth(1)).toHaveText("Chocolatudo");
});
