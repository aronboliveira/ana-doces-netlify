import { expect, test } from "@playwright/test";

// Contact links leave the site, so this suite stubs wa.me: no CI run should
// open a real chat or depend on WhatsApp's availability.
test.beforeEach(async ({ page, context }) => {
  await page.addInitScript(() =>
    sessionStorage.setItem("ana-doces-maintenance-dismissed", "true")
  );
  await context.route("https://wa.me/**", route =>
    route.fulfill({
      status: 200,
      contentType: "text/html",
      body: "<!doctype html><html lang='pt-BR'><title>WhatsApp simulado</title></html>",
    })
  );
});

test("the WhatsApp button opens a single official chat with a preset message", async ({
  page,
  context,
}) => {
  await page.goto("/");
  const link = page.getByRole("link", { name: "Chame no Whatsapp!" });
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/5521983022926\?text=/
  );

  const popupPromise = context.waitForEvent("page");
  await link.click();
  const popup = await popupPromise;
  await popup.waitForURL(/^https:\/\/wa\.me\/5521983022926\?text=/);
  // The anchor sits inside a button: if the click bubbled, the two handlers
  // would each open the same chat and count the tap twice.
  await page.waitForTimeout(250);
  const chats = context
    .pages()
    .filter(candidate => candidate.url().startsWith("https://wa.me/"));
  expect(chats).toHaveLength(1);
  expect(decodeURIComponent(popup.url())).toContain("Gostaria de fazer um pedido");
});

test("the infos modal keeps the official WhatsApp contact link", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Sobre & Autores" }).click();
  const contact = page.locator("#anchorWhatsappContact");
  // The contact block lives inside a collapsed accordion, so assert the link
  // itself rather than its visibility.
  await expect(contact).toBeAttached();
  await expect(contact).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/5521983022926\?text=/
  );
});
