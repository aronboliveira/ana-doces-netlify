import {
  clearMenuUrl,
  menuItemSlug,
  menuUrl,
  readMenuParams,
} from "../../config/menuParams";

describe("menu URL params", () => {
  test("derives product slugs from real <li> ids", () => {
    expect(menuItemSlug("div-Brownie-Recheado__04")).toBe("brownie-recheado");
    expect(menuItemSlug("div-Bolos-caseiros-e-afetivos__01")).toBe(
      "bolos-caseiros-e-afetivos"
    );
    expect(menuItemSlug("div-Mini-Cookies-(Frasco-Personalizado)__08")).toBe(
      "mini-cookies-(frasco-personalizado)"
    );
    expect(menuItemSlug("div-Bolo-de-Ferrero-Rocher®__12")).toBe(
      "bolo-de-ferrero-rocher"
    );
  });

  test("reads both keys regardless of order or encoding", () => {
    expect(readMenuParams("http://x/?&brownie-recheado&Op-Ninho")).toEqual({
      product: "brownie-recheado",
      variation: "Ninho",
    });
    expect(
      readMenuParams("http://x/?Op-M%C3%A9dio&bolos-caseiros-e-afetivos")
    ).toEqual({
      product: "bolos-caseiros-e-afetivos",
      variation: "Médio",
    });
    expect(readMenuParams("http://x/?q=cookie")).toEqual({});
    expect(readMenuParams("http://x/")).toEqual({});
  });

  test("writes the canonical minimal URL and clears only menu keys", () => {
    const opened = menuUrl("bolos-caseiros-e-afetivos", "Médio", "http://x/");
    expect(opened).toBe("http://x/?&bolos-caseiros-e-afetivos&Op-M%C3%A9dio");
    expect(clearMenuUrl(opened)).toBe("http://x/");

    const searched = menuUrl("brownie-recheado", undefined, "http://x/?q=cookie");
    expect(searched).toBe("http://x/?q=cookie&brownie-recheado");
    expect(clearMenuUrl(searched)).toBe("http://x/?q=cookie");
  });
});
