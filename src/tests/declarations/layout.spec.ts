import { readdirSync } from "fs";
import { join, relative } from "path";

/** Content-Disposition for declaration files: everything except the two
 * bootstrap typings must be concentrated in src/declarations/. */
const ALLOWED_AT_SRC_ROOT = new Set(["jsx.d.ts", "vite-env.d.ts"]);

function findDeclarations(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) return findDeclarations(fullPath);
    return entry.name.endsWith(".d.ts") ? [fullPath] : [];
  });
}

describe("declaration file layout", () => {
  test("all *.d.ts files except jsx.d.ts and vite-env.d.ts are in src/declarations", () => {
    const srcRoot = join(process.cwd(), "src");
    const declarationsDir = join(srcRoot, "declarations");
    const misplaced = findDeclarations(srcRoot).filter(file => {
      const rel = relative(srcRoot, file).replaceAll("\\", "/");
      return !rel.startsWith("declarations/") && !ALLOWED_AT_SRC_ROOT.has(rel);
    });
    expect(misplaced.map(file => relative(srcRoot, file))).toEqual([]);

    // The two exceptions really are at src/ root, not duplicated elsewhere.
    for (const name of ALLOWED_AT_SRC_ROOT)
      expect(findDeclarations(srcRoot)).toContain(join(srcRoot, name));
  });
});
