/**
 * ==========================================================
 * NAME: mutationDiffScope.test.ts
 * TYPE: Script unit test suite
 * PURPOSE: Verifies unified diff parsing, range merging, scope glob filtering, argument formatting, base-ref parsing, and Stryker arguments.
 * DEPENDENCIES: vitest, ../../scripts/mutationDiffScope
 * USE CASES: Regression coverage for diff-scoped mutation tooling.
 * ==========================================================
 */
import { describe, expect, it } from "vitest";
import type { DiffLineRanges } from "../../scripts/mutationDiffScope";
import {
  buildStrykerArgs,
  filterDiffLineRangesToScope,
  formatMutationRanges,
  isInMutationScope,
  mergeLineRanges,
  parseBaseRef,
  parseDiffLineRanges,
} from "../../scripts/mutationDiffScope";

describe("parseDiffLineRanges", () => {
  it("extracts new-file line ranges from unified diff hunks", () => {
    const diffOutput = [
      "diff --git a/src/utils/errors.ts b/src/utils/errors.ts",
      "--- a/src/utils/errors.ts",
      "+++ b/src/utils/errors.ts",
      "@@ -1,2 +1,3 @@",
      "+const first = 1;",
      "@@ -10,0 +12,2 @@",
      "+const second = 2;",
      "+const third = 3;",
      "@@ -20,2 +22 @@",
      "-removed",
      "+replacement",
      "@@ -30,2 +32,0 @@",
      "-removed only",
      "diff --git a/src/components/Query/Query.tsx b/src/components/Query/Query.tsx",
      "--- a/src/components/Query/Query.tsx",
      "+++ b/src/components/Query/Query.tsx",
      "@@ -0,0 +1,4 @@",
      "+line one",
      "@@ -8 +8 @@",
      "-old",
      "+new",
    ].join("\n");

    expect(parseDiffLineRanges(diffOutput)).toEqual(
      new Map([
        [
          "src/utils/errors.ts",
          [
            { start: 1, end: 3 },
            { start: 12, end: 13 },
            { start: 22, end: 22 },
          ],
        ],
        [
          "src/components/Query/Query.tsx",
          [
            { start: 1, end: 4 },
            { start: 8, end: 8 },
          ],
        ],
      ]),
    );
  });

  it("skips deletion-only hunks and deleted files", () => {
    const diffOutput = [
      "diff --git a/src/utils/deleted.ts b/src/utils/deleted.ts",
      "--- a/src/utils/deleted.ts",
      "+++ /dev/null",
      "@@ -1,3 +0,0 @@",
      "-deleted",
      "diff --git a/src/utils/errors.ts b/src/utils/errors.ts",
      "--- a/src/utils/errors.ts",
      "+++ b/src/utils/errors.ts",
      "@@ -5,2 +5,0 @@",
      "-removed",
    ].join("\n");

    expect(parseDiffLineRanges(diffOutput)).toEqual(new Map());
  });
});

describe("mergeLineRanges", () => {
  it("sorts and merges overlapping or adjacent ranges", () => {
    expect(
      mergeLineRanges([
        { start: 12, end: 14 },
        { start: 1, end: 2 },
        { start: 3, end: 4 },
        { start: 5, end: 7 },
        { start: 6, end: 9 },
        { start: 20, end: 20 },
      ]),
    ).toEqual([
      { start: 1, end: 9 },
      { start: 12, end: 14 },
      { start: 20, end: 20 },
    ]);
  });
});

describe("mutation scope filtering", () => {
  const patterns = [
    "src/utils/**/*.ts",
    "src/components/Query/**/*.tsx",
    "!src/utils/ignored.ts",
  ];

  it("matches included globs and respects negated patterns", () => {
    expect(isInMutationScope("src/utils/errors.ts", patterns)).toBe(true);
    expect(isInMutationScope("src/utils/nested/deep.ts", patterns)).toBe(
      true,
    );
    expect(isInMutationScope("src/components/Query/Query.tsx", patterns)).toBe(
      true,
    );
    expect(isInMutationScope("src/utils/ignored.ts", patterns)).toBe(false);
    expect(
      isInMutationScope("src/components/SearchBar/SearchBar.tsx", patterns),
    ).toBe(false);
    expect(isInMutationScope("src/components/Query/Query.test.ts", patterns)).toBe(
      false,
    );
  });

  it("drops out-of-scope files and merges ranges for included files", () => {
    const changes: DiffLineRanges = new Map([
      [
        "src/utils/errors.ts",
        [
          { start: 10, end: 11 },
          { start: 1, end: 3 },
        ],
      ],
      ["src/utils/ignored.ts", [{ start: 1, end: 2 }]],
      ["src/components/SearchBar/SearchBar.tsx", [{ start: 5, end: 5 }]],
      ["src/components/Query/Query.tsx", [{ start: 2, end: 4 }]],
    ]);

    expect(filterDiffLineRangesToScope(changes, patterns)).toEqual(
      new Map([
        [
          "src/utils/errors.ts",
          [
            { start: 1, end: 3 },
            { start: 10, end: 11 },
          ],
        ],
        ["src/components/Query/Query.tsx", [{ start: 2, end: 4 }]],
      ]),
    );
  });
});

describe("formatMutationRanges", () => {
  it("formats file mutation ranges for Stryker --mutate", () => {
    const changes: DiffLineRanges = new Map([
      [
        "src/utils/errors.ts",
        [
          { start: 1, end: 3 },
          { start: 10, end: 10 },
        ],
      ],
      ["src/components/Query/Query.tsx", [{ start: 2, end: 4 }]],
    ]);

    expect(formatMutationRanges(changes)).toBe(
      "src/utils/errors.ts:1-3,src/utils/errors.ts:10-10,src/components/Query/Query.tsx:2-4",
    );
  });

  it("returns an empty argument when there are no ranges", () => {
    expect(formatMutationRanges(new Map())).toBe("");
  });
});

describe("buildStrykerArgs", () => {
  it("forces the selected ranges with an isolated incremental file", () => {
    expect(
      buildStrykerArgs("src/utils/errors.ts:1-3", "/tmp/incremental.json"),
    ).toEqual([
      "exec",
      "stryker",
      "run",
      "--force",
      "--mutate",
      "src/utils/errors.ts:1-3",
      "--incrementalFile",
      "/tmp/incremental.json",
    ]);
  });
});

describe("parseBaseRef", () => {
  it("accepts --base, --base=, and MUTATION_BASE_REF", () => {
    expect(parseBaseRef(["--base", "abc123"], {})).toBe("abc123");
    expect(parseBaseRef(["--base=abc123"], {})).toBe("abc123");
    expect(parseBaseRef([], { MUTATION_BASE_REF: "base-env" })).toBe(
      "base-env",
    );
    expect(
      parseBaseRef(["--base", "base-arg"], { MUTATION_BASE_REF: "base-env" }),
    ).toBe("base-arg");
  });

  it("rejects a missing or unknown base argument", () => {
    expect(() => parseBaseRef([], {})).toThrow(/MUTATION_BASE_REF/);
    expect(() => parseBaseRef(["--base"], {})).toThrow(/requires a git ref/);
    expect(() => parseBaseRef(["--unknown"], {})).toThrow(/Unknown argument/);
  });
});
