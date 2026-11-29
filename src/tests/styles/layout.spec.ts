import { readdirSync } from "fs";
import { join, relative } from "path";

/** Every stylesheet must be concentrated in src/styles/ — no component-scoped
 * .scss/.css files should be left beside their components. */
function findStylesheets(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) return findStylesheets(fullPath);
    return /\.(scss|css)$/.test(entry.name) ? [fullPath] : [];
  });
}

describe("stylesheet layout", () => {
  test("all *.scss and *.css files live under src/styles/", () => {
    const srcRoot = join(process.cwd(), "src");
    const misplaced = findStylesheets(srcRoot).filter(
      file => !relative(srcRoot, file).replaceAll("\\", "/").startsWith("styles/")
    );
    expect(misplaced.map(file => relative(srcRoot, file))).toEqual([]);
  });
});
