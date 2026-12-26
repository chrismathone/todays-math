// @vitest-environment node
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

// 경로·예외 사유는 보고서와 같은 표를 쓴다. 새 경로를 이름만 적어 통과시킬 수 없다.
const inventory = readFileSync(
  "docs/planning/tracks/reports/problem-format-writers-20261226.md",
  "utf8",
);
const rows = [
  ...inventory.matchAll(
    /^\| `([^`]+)` \| (넣을 때|앱 거래|뒤에 채움|안 채움|내부) \| (.+) \|$/gm,
  ),
];
const table = new Map(rows.map((m) => [m[1]!, m[2]!]));
const previousInserts = new Set([
  "e2e/helpers/seed.ts",
  "scripts/db/verify-problem-actual-format.ts",
  "scripts/import/bounded-question-reinforcement.ts",
  "scripts/qa/apply-problem-code-migration.ts",
  "scripts/qa/check-reasoning-bank-race.ts",
  "scripts/qa/engine-approval/concurrency.ts",
  "scripts/qa/engine-approval/scale.ts",
  "scripts/qa/engine-approval/trigger-cost.ts",
  "scripts/qa/high-gap-audit/adoption/link-scale.ts",
  "scripts/qa/srs-e5-harness/fixture.ts",
  "scripts/qa/textbook-concurrency-check.ts",
  "scripts/qa/textbook-page-fill/prod-timing-local.ts",
  "scripts/qa/textbook/recovery/local-books.ts",
  "scripts/qa/verify-problem-code-wiring.ts",
]);
const create =
  /\bproblem\s*\.\s*(?:create|upsert)(?:Many)?(?:AndReturn)?\s*\(|\b(?:insert\s+into|merge\s+into|copy)\s+(?:"?public"?\.)?"?problem\b/i;
const change =
  /\bproblem\s*\.\s*update(?:Many)?(?:AndReturn)?\s*\(|\bupdate\s+(?:"?public"?\.)?"?problem\b/i;
const usesCommon = (s: string) =>
  /from ["'][^"']*writeActualFormat(?:\.ts)?["']/.test(s);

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
    const inserts = create.test(source);
    const updates = change.test(source);
    const where = table.get(file);
    if (!inserts && !updates && !source.includes("fillMissingActualFormats("))
      continue;
    seen.add(file);
    if (!where) missing.push(file);
    if (
      inserts &&
      !previousInserts.has(file) &&
      (!usesCommon(source) ||
        !/\b(?:withActualFormat|classifyFact|refreshActualFormats)\s*\(|\.map\(withActualFormat\)/.test(
          source,
        ))
    )
      missing.push(file + " INSERT");
    if (where === "뒤에 채움") {
      // 트랜잭션 내부의 CAS만 담당하는 코어는 명령이 끝난 자리에서 채운다.
      const caller =
        file === "scripts/qa/refreshEngineContentCore.ts"
          ? readFileSync("scripts/qa/refresh-engine-content.ts", "utf8")
          : source;
      if (
        !usesCommon(caller) ||
        !caller.includes("await fillMissingActualFormats(")
      )
        missing.push(file + " UPDATE");
    }
    if (where === "앱 거래" && !usesCommon(source)) missing.push(file + " 앱");
    if (where === "내부" && file !== "src/lib/problem/writeActualFormat.ts")
      missing.push(file + " 내부");
    if (where === "안 채움" && !rows.find((r) => r[1] === file)?.[3]?.trim())
      missing.push(file + " 근거");
    if (
      updates &&
      where === "넣을 때" &&
      ![
        "scripts/import/verified-engine-batch.ts",
        "scripts/qa/apply-choose-all-fix.ts",
        "scripts/qa/bank/double/store.ts",
      ].includes(file)
    )
      missing.push(file + " UPDATE 분류");
  }
  expect(table.size).toBe(rows.length);
  expect(missing).toEqual([]);
  expect([...seen].sort()).toEqual([...table.keys()].sort());
}, 60000);
it("기출 교정은 원장 뒤에 배열 거래로 쓰고 형식 오류를 따로 처리한다", () => {
  const file = readFileSync("scripts/qa/apply-exam-draft-review.ts", "utf8");
  expect(file).toMatch(/await prisma\.\$transaction\(\s*todo\.map\(/);
  expect(file.indexOf("await fillMissingActualFormats(")).toBeGreaterThan(
    file.indexOf("await prisma.$transaction("),
  );
});
it("묶음 키를 지울 수 있는 그림 도구 네 곳을 전수 표에 분류한다", () => {
  for (const file of [
    "scripts/qa/apply-choice-figure-index.ts",
    "scripts/qa/backfill-figure-dimensions.ts",
    "scripts/qa/backfill-figure-source-mm.ts",
    "scripts/qa/swap-figure-files.ts",
  ]) {
    const row = rows.find((r) => r[1] === file);
    expect(row?.[2]).toMatch(/^(뒤에 채움|안 채움)$/);
    expect(row?.[3]).toContain("묶음 키");
  }
});
it("10월 18일 일괄 보정 명령의 실행 파일은 승인본과 바이트까지 같다", () => {
  const approval = JSON.parse(
    readFileSync(
      "docs/planning/tracks/reports/math-question-formats-20261018/claude-backfill-approval.json",
      "utf8",
    ),
  ) as { operatorPath: string; operatorSha256: string };
  expect(approval.operatorPath).toBe(
    "scripts/import/question-group-backfill.ts",
  );
  expect(approval.operatorSha256).toBe(
    "66194f3dcf0ca0b7d4d0069250e2648745efbe3ab3838e9a95e3f3b2f902421a",
  );
  expect(
    createHash("sha256")
      .update(readFileSync(approval.operatorPath))
      .digest("hex"),
  ).toBe(approval.operatorSha256);
  expect(table.get(approval.operatorPath)).toBe("안 채움");
  expect(table.get("scripts/import/assignQuestionGroups.ts")).toBe("뒤에 채움");
  expect(
    readFileSync("scripts/import/load-engine-problems.ts", "utf8"),
  ).toContain(
    'import { assignProvenEngineQuestionGroups } from "./assignQuestionGroups"',
  );
});
it("승인 명세가 고정한 여덟 도구의 원본 해시를 지킨다", () => {
  const manifest = readFileSync(
    "docs/planning/tracks/reports/math-question-formats-20261018/bounded-final-r3/manifest.json",
    "utf8",
  );
  for (const [file, expected] of Object.entries({
    "scripts/figure/attach-hwp-figures.mjs":
      "296ec420bc08eae1018003195c8c1306754b404960541dafc7e4508ba9d61a7f",
    "scripts/figure/attach-load-figures.mjs":
      "243885cc050a27af4b925b2f25b7e4525e9c90d33d61d3c6eb07c45c6750a1c5",
    "scripts/figure/load-figures.mjs":
      "06ac561d4941f381280f0dc240590123f3a87be3bceb1d325a710ea53da3bbe4",
    "scripts/figure/prune-figures.mjs":
      "31c637287a1df1f000bf58aae33a3935d5ec9c974478384c21799fed152293c0",
    "scripts/figure/reconnect-figures.mjs":
      "db412efd99fba108cde74bfa052c80791bb81bcad972d45086ce3b2aa372aa68",
    "scripts/figure/strip-figure-text.ts":
      "5f48dfa5de1f4ee66ba7f6de7df638009b21f8c980bfd0f341bbdad5d599da26",
    "scripts/import/bounded-question-reinforcement.ts":
      "a5599e566846e36c2dbb2556653f62604c96c84f2af5d8fb2f99739e2571e413",
    "scripts/import/protected-question-maintenance.ts":
      "87f7ab0418a7deff716d1cf57c7fc780ca2c23bcb298e58627199a0683d960a6",
  })) {
    expect(manifest).toContain(expected);
    expect(
      createHash("sha256").update(readFileSync(file)).digest("hex"),
      file,
    ).toBe(expected);
  }
});
