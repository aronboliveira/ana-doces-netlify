import {
  EMPTY_MENU_CONFIG,
  fetchMenuConfig,
  getPriceOverride,
  getProductOverride,
  menuProductKey,
  parseMenuConfig,
  parsePriceValue,
  resolveImageOverride,
  safeImageFileName,
} from "src/config/menuConfig";

const rawConfig = {
  version: 1,
  products: {
    "Bolo de Ferrero Rocher®": {
      unavailable: true,
      unavailableText: "  Voltamos   em breve  ",
      imageOverride: "brownie_generic.webp",
      priceOverrides: {
        "Pequeno — Bolo de Ferrero Rocher®": "R$ 160,00",
        Banana: { grande: "60,00", Medio: "55.5" },
      },
    },
    "Mini Brownies (Frasco Personalizado)": { price: "30.00" },
    "produto inválido": "not-an-object",
  },
};

describe("menu config schema", () => {
  test("normalizes product keys", () => {
    expect(menuProductKey("Bolo de Ferrero Rocher®")).toBe(
      "bolo-de-ferrero-rocher"
    );
    expect(menuProductKey("  Geleias artesanais (Frutas da época)  ")).toBe(
      "geleias-artesanais-frutas-da-epoca"
    );
    expect(menuProductKey("")).toBe("");
  });

  test("validates and canonicalizes prices", () => {
    expect(parsePriceValue("R$ 12,50")).toBe("12,50");
    expect(parsePriceValue("12.5")).toBe("12,5");
    expect(parsePriceValue("12")).toBe("12");
    expect(parsePriceValue("abc")).toBeUndefined();
    expect(parsePriceValue("-1")).toBeUndefined();
    expect(parsePriceValue(12)).toBeUndefined();
  });

  test("parses a valid snapshot", () => {
    const parsed = parseMenuConfig(rawConfig);
    expect(parsed).not.toBeNull();
    expect(parsed?.version).toBe(1);
    expect(parsed?.products["bolo-de-ferrero-rocher"]).toEqual({
      unavailable: true,
      unavailableText: "Voltamos em breve",
      imageOverride: "brownie_generic.webp",
      priceOverrides: {
        "Pequeno — Bolo de Ferrero Rocher®": "160,00",
        Banana: { "médio": "55,5", grande: "60,00" },
      },
    });
    // Malformed entries are skipped, not fatal.
    expect(parsed?.products["produto-invalido"]).toBeUndefined();
    expect(
      parsed?.products["mini-brownies-frasco-personalizado"]
    ).toEqual({ price: "30,00" });
  });

  test("rejects payloads it cannot understand", () => {
    expect(parseMenuConfig(null)).toBeNull();
    expect(parseMenuConfig([])).toBeNull();
    expect(parseMenuConfig({ version: 2, products: {} })).toBeNull();
    expect(parseMenuConfig({ version: 1 })).toBeNull();
    expect(parseMenuConfig({ version: 1, products: [] })).toBeNull();
  });

  test("returns an empty but valid config for an empty product map", () => {
    expect(parseMenuConfig({ version: 1, products: {} })).toEqual({
      version: 1,
      products: {},
    });
  });

  test("looks products up by normalized key or exact name", () => {
    const config = parseMenuConfig(rawConfig)!;
    expect(
      getProductOverride(config, "bolo de ferrero rocher")
    ).toBeDefined();
    expect(getProductOverride(config, "Bolo de Ferrero Rocher®")).toBeDefined();
    expect(getProductOverride(config, "Inexistente")).toBeUndefined();
    expect(getProductOverride(EMPTY_MENU_CONFIG, "Qualquer")).toBeUndefined();
  });

  test("looks price overrides up by label first, then flavor", () => {
    const config = parseMenuConfig(rawConfig)!;
    expect(
      getPriceOverride(
        config,
        "Bolo de Ferrero Rocher®",
        "Pequeno — Bolo de Ferrero Rocher®",
        "Bolo de Ferrero Rocher®"
      )
    ).toBe("160,00");
    expect(
      getPriceOverride(
        config,
        "Bolo de Ferrero Rocher®",
        "Banana",
        "Banana"
      )
    ).toEqual({ "médio": "55,5", grande: "60,00" });
    expect(
      getPriceOverride(
        config,
        "Bolo de Ferrero Rocher®",
        "Chocolate",
        "Chocolate"
      )
    ).toBeUndefined();
  });
});

describe("image overrides", () => {
  test("accepts filenames under the centralized /img/ root", () => {
    expect(safeImageFileName("regular-cookie.webp")).toBe(
      "regular-cookie.webp"
    );
    expect(resolveImageOverride("regular-cookie.webp")).toBe(
      "/img/regular-cookie.webp"
    );
    expect(resolveImageOverride("nova-foto.PNG")).toBe("/img/nova-foto.PNG");
  });

  test("rejects traversal, directories and external URLs", () => {
    for (const value of [
      "../secret.webp",
      "img/regular-cookie.webp",
      "http://evil.example/x.webp",
      "cookie.svg",
      "",
      null,
      42,
    ])
      expect(resolveImageOverride(value)).toBeUndefined();
  });
});

describe("fetchMenuConfig", () => {
  const validBody = {
    version: 1,
    products: { brownie: { unavailable: true } },
  };
  const okResponse = (body: unknown) => ({
    ok: true,
    status: 200,
    headers: { get: () => "application/json" },
    json: async () => body,
  });

  let warn: jest.SpyInstance;
  let previousEnabled: string | undefined;
  beforeEach(() => {
    previousEnabled = process.env.menu_config_enabled;
    // The probe is opt-in; most cases here exercise the enabled path.
    process.env.menu_config_enabled = "1";
    warn = jest.spyOn(console, "warn").mockImplementation();
  });
  afterEach(() => {
    if (previousEnabled === undefined) delete process.env.menu_config_enabled;
    else process.env.menu_config_enabled = previousEnabled;
    warn.mockRestore();
  });

  test("returns a validated snapshot", async () => {
    const fetchImpl = jest.fn(async () => okResponse(validBody));
    await expect(
      fetchMenuConfig({ url: "/api/menu-config", fetchImpl })
    ).resolves.toEqual({
      version: 1,
      products: { brownie: { unavailable: true } },
    });
    expect(fetchImpl).toHaveBeenCalledWith(
      "/api/menu-config",
      expect.objectContaining({ cache: "no-store" })
    );
  });

  test("falls back on non-2xx responses", async () => {
    const fetchImpl = jest.fn(async () => ({
      ...okResponse({}),
      ok: false,
      status: 404,
    }));
    await expect(fetchMenuConfig({ fetchImpl })).resolves.toBeNull();
    expect(warn).toHaveBeenCalled();
  });

  test("falls back on a non-JSON content type", async () => {
    const fetchImpl = jest.fn(async () => ({
      ...okResponse({}),
      headers: { get: () => "text/html" },
    }));
    await expect(fetchMenuConfig({ fetchImpl })).resolves.toBeNull();
    expect(warn).toHaveBeenCalled();
  });

  test("falls back on malformed JSON", async () => {
    const fetchImpl = jest.fn(async () => ({
      ...okResponse(null),
      json: async () => {
        throw new Error("bad json");
      },
    }));
    await expect(fetchMenuConfig({ fetchImpl })).resolves.toBeNull();
    expect(warn).toHaveBeenCalled();
  });

  test("falls back on invalid schemas", async () => {
    const fetchImpl = jest.fn(async () =>
      okResponse({ version: 99, products: {} })
    );
    await expect(fetchMenuConfig({ fetchImpl })).resolves.toBeNull();
    expect(warn).toHaveBeenCalled();
  });

  test("falls back on network errors", async () => {
    const fetchImpl = jest.fn(async () => {
      throw new Error("offline");
    });
    await expect(fetchMenuConfig({ fetchImpl })).resolves.toBeNull();
    expect(warn).toHaveBeenCalled();
  });

  test("aborts and falls back when the timeout elapses", async () => {
    const fetchImpl = jest.fn(
      (_url: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new Error("aborted"))
          );
        })
    );
    await expect(
      fetchMenuConfig({ fetchImpl, timeoutMs: 5 })
    ).resolves.toBeNull();
    expect(warn).toHaveBeenCalled();
  });

  test("never hits the network implicitly in tests", async () => {
    await expect(fetchMenuConfig()).resolves.toBeNull();
  });

  test("does not probe (or warn) while the opt-in flag is off", async () => {
    delete process.env.menu_config_enabled;
    const fetchImpl = jest.fn();
    await expect(fetchMenuConfig({ fetchImpl })).resolves.toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  test("an explicit url still wins with the flag off", async () => {
    delete process.env.menu_config_enabled;
    const fetchImpl = jest.fn(async () => okResponse(validBody));
    await expect(
      fetchMenuConfig({ url: "/snapshot.json", fetchImpl })
    ).resolves.toEqual({
      version: 1,
      products: { brownie: { unavailable: true } },
    });
  });
});
