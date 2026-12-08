import {
  ASSET_PATHS,
  ASSET_ROOTS,
  imgPath,
} from "src/config/assetPaths";

describe("centralized asset paths", () => {
  test("every path derives from the single /img/ root", () => {
    expect(imgPath("sample.webp")).toBe("/img/sample.webp");
    expect(ASSET_PATHS.img.logo).toBe(`${ASSET_ROOTS.img}AnaDoces_colorido.webp`);
    expect(ASSET_PATHS.img.products.brownieRecheado).toBe(
      "/img/brownie_generic.webp"
    );
    expect(ASSET_PATHS.img.products.cookieRecheado).toBe(
      "/img/regular-cookie.webp"
    );
  });

  test("the record is recursively frozen", () => {
    expect(Object.isFrozen(ASSET_PATHS)).toBe(true);
    expect(Object.isFrozen(ASSET_PATHS.img)).toBe(true);
    expect(Object.isFrozen(ASSET_PATHS.img.products)).toBe(true);
    expect(Object.isFrozen(ASSET_PATHS.img.authors)).toBe(true);
  });
});
