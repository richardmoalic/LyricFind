import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export interface LineRange {
  start: number;
  end: number;
}

export type DiffLineRanges = Map<string, LineRange[]>;

const BASE_REF_ENV = "MUTATION_BASE_REF";
const HUNK_HEADER_PATTERN = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/;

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

export function formatMutationRanges(changes: DiffLineRanges): string {
  return [...changes.entries()]
    .flatMap(([file, ranges]) =>
      ranges.map(({ start, end }) => `${file}:${start}-${end}`),
    )
    .join(",");
}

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
