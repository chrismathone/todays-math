// @vitest-environment node
/**
 * 공통수학1 밖 다섯 과목의 보강 문항 가운데 검수에서 흠이 없던 것만 여는 명부.
 * DB 도 생성 코드도 부르지 않는다. 엔진과의 대조는 명부를 만들 때(build.ts), DB 와의 대조는 승인할 때 한다.
 */
import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  readWanted,
  SOURCES,
  wantedOf,
} from "../../../scripts/qa/engine-approval/rows";
import {
  digestOf,
  openFaults,
  OPEN_VERSION,
  type OpenManifest,
} from "../../../scripts/qa/high-gap-audit/open/manifest";
import { parseHighExternalId } from "@/lib/high/loadKey";
import { OPEN_MANIFESTS } from "@/lib/problem/engineApprovalManifests";

const json = gunzipSync(readFileSync(SOURCES.gap)).toString("utf8");
const manifest = JSON.parse(json) as OpenManifest;
const wanted = readWanted("gap");

it("검수에서 흠이 없던 1,607행만 담고, 과목마다 보고한 수와 같다", () => {
  const byGrade: Record<string, number> = {};
  for (const r of manifest.rows) byGrade[r.grade] = (byGrade[r.grade] ?? 0) + 1;
  expect(byGrade).toEqual({
    공통수학2: 411,
    대수: 351,
    미적분1: 382,
    "확률과 통계": 459,
    기하: 4,
  });
  expect(wanted).toHaveLength(1607);
  expect(openFaults(manifest)).toEqual([]);
});

it("명부에는 문항의 글이 없다", () => {
  for (const r of manifest.rows)
    expect(Object.keys(r).sort()).toEqual([
      "actualFormat",
      "difficulty",
      "externalId",
      "familyKey",
      "grade",
      "questionType",
      "rowDigest",
      "unitId",
    ]);
});

it("명부의 지문이 공개 지문에 들어 있다", () => {
  expect(OPEN_MANIFESTS.map((m) => m.sha256)).toContain(wanted[0]!.manifestSha);
});

it("겹친 행 · 다른 과목 · 열쇠와 다른 형식은 명부가 거절한다", () => {
  const [a, b] = manifest.rows;
  const bad = (rows: OpenManifest["rows"]) =>
    openFaults({ ...manifest, rows }).length;
  expect(bad([a!, b!])).toBe(0);
  expect(bad([a!, a!])).toBeGreaterThan(0);
  expect(bad([{ ...a!, grade: "공통수학1" }])).toBeGreaterThan(0);
  expect(bad([{ ...a!, familyKey: b!.familyKey + "x" }])).toBeGreaterThan(0);
  expect(
    bad([
      {
        ...a!,
        questionType: a!.questionType === "객관식" ? "단답형" : "객관식",
      },
    ]),
  ).toBeGreaterThan(0);
  expect(() =>
    wantedOf("gap", JSON.stringify({ ...manifest, rows: [a, a] })),
  ).toThrow();
});

it("DB 의 행이 한 칸이라도 다르면 승인하지 않는다", () => {
  const first = manifest.rows[0]!;
  const at = parseHighExternalId(first.externalId)!;
  const row = {
    id: "00000000-0000-4000-8000-000000000001",
    externalId: first.externalId,
    familyKey: first.familyKey,
    unitId: first.unitId,
    grade: first.grade,
    chapter: "단원",
    section: at.typeKey.split("|")[1]!,
    difficulty: first.difficulty,
    problemType: "유형",
    questionType: first.questionType,
    content: "발문",
    answer: "답",
    solution: "풀이",
    figureSvg: null as string | null,
    figureSource: null as string | null,
    solutionSource: "none",
    actualFormat: first.actualFormat as string | null,
    actualFormatDigest: "f".repeat(64) as string | null,
    groupKey: null,
    plain: true,
    metadata: {
      schemaVersion: 1,
      contentDomain: null,
      abilityDomain: null,
      typeKey: at.typeKey,
      provenance: "engine",
      details: {},
    } as never,
    approvedSha: null,
    approvedDigest: null,
  };
  const [want] = wantedOf(
    "gap",
    JSON.stringify({
      ...manifest,
      version: OPEN_VERSION,
      rows: [{ ...first, rowDigest: digestOf(row) }],
    }),
  );
  expect(want!.faults(row)).toEqual([]);
  for (const change of [
    { content: "발문 " },
    { answer: "답 " },
    { solution: "풀이 " },
    { difficulty: "심화상" },
    { unitId: "00000000-0000-4000-8000-000000000002" },
    { figureSvg: "<svg/>", figureSource: "engine" },
    { figureSource: "scan" },
    { solutionSource: "ai" },
    { actualFormat: null },
    { actualFormatDigest: null },
    { metadata: null },
  ])
    expect(
      want!.faults({ ...row, ...change }),
      JSON.stringify(change),
    ).not.toEqual([]);
});
