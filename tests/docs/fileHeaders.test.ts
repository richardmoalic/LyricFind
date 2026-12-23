/**
 * ==========================================================
 * NAME: fileHeaders.test.ts
 * TYPE: Test suite
 * PURPOSE: Verifies every hand-authored TypeScript/TSX file starts with the complete file-header-doc-block, uses a controlled TYPE vocabulary, and contains substantive header content.
 * DEPENDENCIES: node:fs, node:path, vitest
 * USE CASES: Prevent missing, malformed, or low-quality module header metadata in CI.
 * ==========================================================
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SOURCE_DIRS = ["src", "scripts", "tests", "playwright"];
const ROOT_FILES = ["vite.config.ts", "playwright.config.ts"];
const REQUIRED_FIELDS = ["NAME", "TYPE", "PURPOSE", "DEPENDENCIES", "USE CASES"];
const SEPARATOR = " * ==========================================================";
const ALLOWED_TYPES = new Set([
  "React component",
  "React hook",
  "Utility module",
  "Type definitions",
  "Entry point",
  "Test suite",
  "Configuration module",
  "Tooling script",
]);
const PLACEHOLDER_PATTERNS = [
  "todo",
  "tbd",
  "fixme",
  "placeholder",
  "lorem",
  "to be determined",
];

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

function hasPlaceholder(value: string): boolean {
  const lower = value.toLowerCase();
  return PLACEHOLDER_PATTERNS.some(
    (pattern) => new RegExp(`\\b${pattern}\\b`).test(lower),
  );
}

describe("file-header-doc-block", () => {
  it("checks every hand-authored TypeScript/TSX file", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files)("%s has a complete, valid header", (file) => {
    const lines = readFileSync(file, "utf8").split(/\r?\n/);
    const failures: string[] = [];

    if (lines[0] !== "/**") {
      failures.push("line 1 is not /**");
    }
    if (lines[1] !== SEPARATOR) {
      failures.push("line 2 is not the separator");
    }

    REQUIRED_FIELDS.forEach((field, index) => {
      const line = lines[index + 2];
      if (!line) {
        failures.push(`missing ${field} field`);
        return;
      }
      const match = line.match(/^ \* ([A-Z ]+): (.+)$/);
      if (!match) {
        failures.push(`${field} field is malformed`);
        return;
      }
      const [, parsedField, value] = match;
      if (parsedField !== field) {
        failures.push(`${field} field is out of order`);
      }

      if (field === "NAME") {
        if (value !== path.basename(file)) {
          failures.push(
            `NAME value "${value}" does not match basename "${path.basename(
              file,
            )}"`,
          );
        }
      } else if (field === "TYPE") {
        if (!ALLOWED_TYPES.has(value)) {
          failures.push(
            `TYPE value "${value}" is not in the controlled vocabulary`,
          );
        }
      } else if (field === "PURPOSE" || field === "USE CASES") {
        if (value.length < 10) {
          failures.push(`${field} value is too short: "${value}"`);
        }
        if (hasPlaceholder(value)) {
          failures.push(`${field} value contains placeholder text: "${value}"`);
        }
      } else if (field === "DEPENDENCIES") {
        if (value.trim().length === 0) {
          failures.push("DEPENDENCIES value is empty");
        }
      }
    });

    const endIndex = REQUIRED_FIELDS.length + 2;
    if (lines[endIndex] !== SEPARATOR) {
      failures.push("missing closing separator");
    }
    if (lines[endIndex + 1] !== " */") {
      failures.push("missing closing comment");
    }

    expect(failures).toEqual([]);
  });
});
