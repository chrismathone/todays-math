// @vitest-environment node
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

// 경로·예외 사유는 보고서와 같은 표를 쓴다. 새 경로를 이름만 적어 통과시킬 수 없다.
const inventory = readFileSync(
  "docs/planning/tracks/reports/problem-format-writers-20261226.md",
  "utf8",
);
const rows = [
  ...inventory.matchAll(/^\| `([^`]+)` \| (고침|예외) \| (.+) \|$/gm),
];
const writers = rows.filter((m) => m[2] === "고침").map((m) => m[1]!);
const exceptions = rows.filter((m) => m[2] === "예외").map((m) => m[1]!);

it("문항 생성·갱신 경로에 공용 형식 판정을 연결하거나 예외 사유를 남긴다", () => {
  const files = execFileSync(
    "git",
    [
      "ls-files",
      "-co",
      "--exclude-standard",
      "-z",
      "scripts",
      "src",
      "prisma",
      "e2e",
    ],
    { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 },
  ).split("\0");
  const seen = new Set<string>();
  const missing: string[] = [];
  for (const file of files) {
    if (
      !/\.(?:[cm]?[jt]sx?|py|sql)$/.test(file) ||
      /\/(__tests__|migrations)\/|\.test\./.test(file)
    )
      continue;
    const source = readFileSync(file, "utf8");
    if (
      !/\b(?:updateProblems?WithFormat\s*\(|problem\s*\.\s*(?:create|update|upsert)(?:Many)?(?:AndReturn)?\s*\()|\b(?:insert\s+into|update|merge\s+into|copy)\s+(?:"?public"?\.)?"?problem\b/i.test(
        source,
      )
    )
      continue;
    if (exceptions.includes(file)) continue;
    if (
      !/from ["'][^"']*writeActualFormat(?:\.ts)?["']|(?:tsRequire|fromTypeScript)\(\s*["'][^"']*writeActualFormat\.ts["']/.test(
        source,
      )
    )
      missing.push(file);
    seen.add(file);
    if (
      !/\b(?:withActualFormat|refreshActualFormats|classifyFact|updateProblemWithFormat|updateProblemsWithFormat)\s*\(/.test(
        source,
      ) &&
      !/\.map\(withActualFormat\)/.test(source)
    )
      missing.push(file);
  }
  expect(new Set([...writers, ...exceptions]).size).toBe(rows.length);
  expect(missing).toEqual([]);
  expect([...seen].sort()).toEqual([...writers].sort());
}, 60000);
