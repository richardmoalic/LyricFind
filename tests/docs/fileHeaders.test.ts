/**
 * ==========================================================
 * NAME: fileHeaders.test.ts
 * TYPE: Repository convention test suite
 * PURPOSE: Verifies every hand-authored TypeScript/TSX file starts with the complete file-header-doc-block and matching basename.
 * DEPENDENCIES: node:fs, node:path, vitest
 * USE CASES: Preventing missing or malformed module header metadata in CI.
 * ==========================================================
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SOURCE_DIRS = ["src", "scripts", "tests", "playwright"];
const ROOT_FILES = ["vite.config.ts", "playwright.config.ts"];
const REQUIRED_FIELDS = ["NAME", "TYPE", "PURPOSE", "DEPENDENCIES", "USE CASES"];
const SEPARATOR = " * ==========================================================";

function collectTypeScriptFiles(directory: string): string[] {
  const entries = readdirSync(directory, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectTypeScriptFiles(fullPath));
    } else if (entry.isFile() && /\.tsx?$/.test(entry.name)) {
      files.push(fullPath);
    }
  }

  return files;
}

const files = [
  ...SOURCE_DIRS.flatMap(collectTypeScriptFiles),
  ...ROOT_FILES,
].sort();

describe("file-header-doc-block", () => {
  it("checks every hand-authored TypeScript/TSX file", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files)("%s starts with required header fields", (file) => {
    const lines = readFileSync(file, "utf8").split(/\r?\n/);

    expect(lines[0]).toBe("/**");
    expect(lines[1]).toBe(SEPARATOR);

    REQUIRED_FIELDS.forEach((field, index) => {
      expect(lines[index + 2]).toMatch(new RegExp(`^ \\* ${field}: \\S`));
    });

    const nameField = lines[2]?.replace(/^ \* NAME: /, "");
    expect(nameField).toBe(path.basename(file));
    expect(lines[REQUIRED_FIELDS.length + 2]).toBe(SEPARATOR);
    expect(lines[REQUIRED_FIELDS.length + 3]).toBe(" */");
  });
});
