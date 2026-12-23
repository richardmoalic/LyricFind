/**
 * ==========================================================
 * NAME: mutationDiffScope.ts
 * TYPE: Mutation-testing CLI/script module
 * PURPOSE: Computes changed new-file line ranges from git diff, filters them to Stryker scope, and invokes diff-scoped mutation runs.
 * DEPENDENCIES: node:child_process, node:fs, node:os, node:path, node:url
 * USE CASES: Pull-request mutation workflow, base-ref parsing, range merging/formatting, and Stryker argument construction.
 * ==========================================================
 */
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Inclusive line range in a changed file.
 */
export interface LineRange {
  /** First line number in the range. */
  start: number;
  /** Last line number in the range. */
  end: number;
}

/** Map of repository-relative file paths to changed line ranges. */
export type DiffLineRanges = Map<string, LineRange[]>;

const BASE_REF_ENV = "MUTATION_BASE_REF";
const HUNK_HEADER_PATTERN = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/;

/**
 * Extracts and merges changed new-file line ranges from unified git diff output.
 *
 * @param diffOutput - Output from `git diff --unified=0`.
 * @returns Map of file paths to merged line ranges.
 */
export function parseDiffLineRanges(diffOutput: string): DiffLineRanges {
  const rangesByFile: DiffLineRanges = new Map();
  let currentFile: string | undefined;

  for (const line of diffOutput.split(/\r?\n/)) {
    if (line.startsWith("diff --git ")) {
      currentFile = undefined;
      continue;
    }

    if (line.startsWith("+++ ")) {
      const target = line.slice(4).trimEnd();
      if (target === "/dev/null") {
        currentFile = undefined;
      } else if (target.startsWith("b/")) {
        currentFile = target.slice(2);
      } else {
        currentFile = target;
      }
      continue;
    }

    if (!currentFile) {
      continue;
    }

    const hunk = HUNK_HEADER_PATTERN.exec(line);
    if (!hunk) {
      continue;
    }

    const start = Number.parseInt(hunk[1], 10);
    const count = hunk[2] === undefined ? 1 : Number.parseInt(hunk[2], 10);
    if (count === 0) {
      continue;
    }

    const ranges = rangesByFile.get(currentFile) ?? [];
    ranges.push({ start, end: start + count - 1 });
    rangesByFile.set(currentFile, ranges);
  }

  for (const [file, ranges] of rangesByFile) {
    rangesByFile.set(file, mergeLineRanges(ranges));
  }

  return rangesByFile;
}

/**
 * Sorts and merges overlapping or adjacent line ranges.
 *
 * @param ranges - Line ranges to merge.
 * @returns New sorted, merged line ranges.
 */
export function mergeLineRanges(
  ranges: readonly LineRange[],
): LineRange[] {
  const sorted = [...ranges].sort(
    (first, second) => first.start - second.start || first.end - second.end,
  );
  const merged: LineRange[] = [];

  for (const range of sorted) {
    const previous = merged[merged.length - 1];
    if (previous && range.start <= previous.end + 1) {
      previous.end = Math.max(previous.end, range.end);
    } else {
      merged.push({ ...range });
    }
  }

  return merged;
}

/**
 * Checks whether a file matches the ordered Stryker mutate patterns.
 *
 * @param filePath - Repository-relative file path.
 * @param mutatePatterns - Include globs and `!` negated globs.
 * @returns `true` when the file is included by the final matching pattern.
 */
export function isInMutationScope(
  filePath: string,
  mutatePatterns: readonly string[],
): boolean {
  let included = false;

  for (const pattern of mutatePatterns) {
    const negated = pattern.startsWith("!");
    const glob = negated ? pattern.slice(1) : pattern;
    if (path.posix.matchesGlob(filePath, glob)) {
      included = !negated;
    }
  }

  return included;
}

// Stryker's CLI --mutate replaces the configured mutate array, so filter
// changed files against stryker.config.json before building the argument.
/**
 * Filters changed line ranges to files included in the mutation scope.
 *
 * @param changes - Diff line ranges keyed by file path.
 * @param mutatePatterns - Include globs and `!` negated globs.
 * @returns Ranges for in-scope files only, with ranges merged.
 */
export function filterDiffLineRangesToScope(
  changes: DiffLineRanges,
  mutatePatterns: readonly string[],
): DiffLineRanges {
  const scoped: DiffLineRanges = new Map();

  for (const [file, ranges] of changes) {
    if (isInMutationScope(file, mutatePatterns)) {
      scoped.set(file, mergeLineRanges(ranges));
    }
  }

  return scoped;
}

/**
 * Formats changed ranges as a comma-separated Stryker `--mutate` argument.
 *
 * @param changes - Diff line ranges keyed by file path.
 * @returns Stryker mutation range list, or an empty string when none changed.
 */
export function formatMutationRanges(changes: DiffLineRanges): string {
  return [...changes.entries()]
    .flatMap(([file, ranges]) =>
      ranges.map(({ start, end }) => `${file}:${start}-${end}`),
    )
    .join(",");
}

/**
 * Resolves the mutation base git ref from CLI arguments or `MUTATION_BASE_REF`.
 *
 * @param argv - CLI arguments after the script name.
 * @param env - Environment variables to inspect.
 * @returns The resolved base ref.
 * @throws When the ref is missing or arguments are invalid.
 */
export function parseBaseRef(
  argv: readonly string[],
  env: NodeJS.ProcessEnv = process.env,
): string {
  let baseRef = env[BASE_REF_ENV]?.trim() ?? "";

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--") {
      continue;
    }
    if (argument === "--base") {
      const value = argv[index + 1];
      if (!value) {
        throw new Error("--base requires a git ref.");
      }
      baseRef = value.trim();
      index += 1;
    } else if (argument.startsWith("--base=")) {
      baseRef = argument.slice("--base=".length).trim();
    } else {
      throw new Error(`Unknown argument: ${argument}`);
    }
  }

  if (!baseRef) {
    throw new Error(
      `Provide --base <git-ref> or set ${BASE_REF_ENV}.`,
    );
  }

  return baseRef;
}

function readMutationPatterns(configPath: string): string[] {
  const parsed: unknown = JSON.parse(readFileSync(configPath, "utf8"));
  if (typeof parsed !== "object" || parsed === null) {
    throw new Error(`${configPath} must contain a JSON object.`);
  }

  const mutate = (parsed as Record<string, unknown>).mutate;
  if (!Array.isArray(mutate)) {
    throw new Error(`${configPath} must define "mutate" as an array.`);
  }

  const patterns: string[] = [];
  for (const entry of mutate as unknown[]) {
    if (typeof entry !== "string") {
      throw new Error(`${configPath} "mutate" entries must be strings.`);
    }
    patterns.push(entry);
  }
  return patterns;
}

function readGitDiff(cwd: string, baseRef: string): string {
  return execFileSync(
    "git",
    [
      "-c",
      "core.quotePath=false",
      "diff",
      "--unified=0",
      "--no-color",
      "--no-ext-diff",
      "--diff-filter=ACMRT",
      `${baseRef}...HEAD`,
      "--",
    ],
    {
      cwd,
      encoding: "utf8",
      maxBuffer: 16 * 1024 * 1024,
    },
  );
}

/**
 * Builds the `pnpm exec stryker` argument list for a diff-scoped run.
 *
 * @param mutateArgument - Formatted `--mutate` range argument.
 * @param incrementalFile - Isolated incremental cache file path.
 * @returns Argument list for spawning pnpm.
 */
export function buildStrykerArgs(
  mutateArgument: string,
  incrementalFile: string,
): string[] {
  return [
    "exec",
    "stryker",
    "run",
    "--force",
    "--mutate",
    mutateArgument,
    "--incrementalFile",
    incrementalFile,
  ];
}

function formatScopeSummary(changes: DiffLineRanges): string {
  return [...changes.entries()]
    .map(
      ([file, ranges]) =>
        `  ${file}: ${ranges
          .map(({ start, end }) => (start === end ? `${start}` : `${start}-${end}`))
          .join(", ")}`,
    )
    .join("\n");
}

function runMutationDiff(baseRef: string, cwd: string): number {
  const configPath = path.resolve(cwd, "stryker.config.json");
  const mutationPatterns = readMutationPatterns(configPath);
  const diffOutput = readGitDiff(cwd, baseRef);
  const changes = filterDiffLineRangesToScope(
    parseDiffLineRanges(diffOutput),
    mutationPatterns,
  );
  const mutateArgument = formatMutationRanges(changes);

  if (!mutateArgument) {
    console.log(
      "No mutation-scoped lines changed; skipping mutation tests.",
    );
    return 0;
  }

  console.log(
    `Running diff-scoped mutation tests for:\n${formatScopeSummary(changes)}`,
  );

  const pnpm = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
  // Isolate incremental state so stale full-run results cannot affect this
  // diff-scoped report or its threshold check.
  const incrementalDir = mkdtempSync(
    path.join(tmpdir(), "lyricfind-stryker-diff-"),
  );

  try {
    const incrementalFile = path.join(
      incrementalDir,
      "stryker-incremental.json",
    );
    const result = spawnSync(
      pnpm,
      buildStrykerArgs(mutateArgument, incrementalFile),
      { cwd, stdio: "inherit", env: process.env },
    );

    if (result.error) {
      throw result.error;
    }

    return result.status ?? 1;
  } finally {
    rmSync(incrementalDir, { recursive: true, force: true });
  }
}

function isEntryPoint(): boolean {
  const entry = process.argv[1];
  if (entry === undefined) {
    return false;
  }
  return path.resolve(entry) === fileURLToPath(import.meta.url);
}

if (isEntryPoint()) {
  try {
    const baseRef = parseBaseRef(process.argv.slice(2));
    process.exitCode = runMutationDiff(baseRef, process.cwd());
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`mutation-diff: ${message}`);
    process.exitCode = 1;
  }
}
