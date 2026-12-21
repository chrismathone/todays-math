// @vitest-environment node
/**
 * 운영 빌드 산출물 예산 (P3a — `docs/planning/build-memory-plan-20261128.md`).
 *
 * 2026-11-28 의 OOM 은 데이터가 코드로 묶여 서버 청크가 11MB 씩 두 벌, 그 위에 서버 소스맵
 * 336MB 가 얹힌 것이었다. 그 모양이 다시 생기면 빌드가 끝난 자리에서 바로 운다.
 */
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  judgeBuild,
  measureBuild,
} from "../../../scripts/deploy/build-budget.mjs";
import budget from "../../../scripts/deploy/build-budget.json";

const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true });
});

/** 파일 이름 → 바이트 수(같은 숫자는 같은 내용이 아니도록 이름을 섞는다). */
function output(files: Record<string, number>) {
  const root = mkdtempSync(join(tmpdir(), "budget-"));
  dirs.push(root);
  for (const [name, size] of Object.entries(files)) {
    const path = join(root, name);
    mkdirSync(join(path, ".."), { recursive: true });
    writeFileSync(path, name.padEnd(size, "x"));
  }
  return root;
}

const healthy = {
  "server/chunks/a.js": 1_000,
  "server/app/page.js": 2_000,
  "static/chunks/b.js": 1_500,
};
const limits = {
  ...budget,
  limits: {
    ...budget.limits,
    serverJsBytes: 10_000,
    serverMaxChunkBytes: 4_000,
    reasoningMaxChunkBytes: undefined,
    staticJsBytes: 10_000,
    staticMaxChunkBytes: 4_000,
    largeChunkBytes: 2_500,
    largeServerChunks: 1,
  },
  baseline: {
    ...budget.baseline,
    serverJsBytes: 3_000,
    staticJsBytes: 1_500,
  },
};

describe("build artifact budget", () => {
  it("passes a healthy build and reports what it measured", () => {
    const measured = measureBuild(output(healthy), limits.limits);
    expect(measured).toMatchObject({
      serverJsBytes: 3_000,
      serverMaxChunk: { bytes: 2_000 },
      serverMaps: 0,
      staticJsBytes: 1_500,
      staticMaxChunk: { bytes: 1_500 },
    });
    expect(judgeBuild(measured, limits)).toEqual({
      failures: [],
      warnings: [],
    });
  });

  it.each([
    ["server source maps", { "server/chunks/a.js.map": 10 }, /소스맵/],
    [
      "an oversized server chunk",
      { "server/chunks/data.js": 5_000 },
      /서버 청크/,
    ],
    [
      "an oversized browser chunk",
      { "static/chunks/data.js": 5_000 },
      /브라우저 청크/,
    ],
    [
      "a new large data chunk",
      { "server/chunks/one.js": 3_000, "server/chunks/two.js": 3_100 },
      /큰 서버 청크/,
    ],
    [
      "server JS past the total",
      { "server/chunks/c.js": 3_900, "server/chunks/d.js": 3_900 },
      /서버 JS/,
    ],
  ])("fails on %s", (_, extra, message) => {
    const { failures } = judgeBuild(
      measureBuild(output({ ...healthy, ...extra }), limits.limits),
      limits,
    );
    expect(failures.join("\n")).toMatch(message);
  });

  it("counts one large chunk once even when routes ship identical copies", () => {
    // 같은 내용의 청크가 경로마다 한 벌씩 나오는 것은 새 데이터가 아니다.
    const root = output(healthy);
    for (const name of ["x", "y", "z"]) {
      const path = join(root, `server/chunks/${name}.js`);
      writeFileSync(path, "same".padEnd(3_000, "x"));
    }
    const measured = measureBuild(root, limits.limits);
    expect(measured.largeServerChunks).toHaveLength(1);
    const roomy = {
      ...limits,
      limits: { ...limits.limits, serverJsBytes: 20_000, largeChunkCopies: 3 },
    };
    expect(judgeBuild(measured, roomy).failures).toEqual([]);
  });

  it("fails when one large chunk ships as identical copies under different names", () => {
    // 2026-12-21 — 온톨로지 질의 엔진 4.6MB 청크가 진입 모듈마다 이름만 달리해 네 벌(13.85MB 중복).
    // 개수 검사는 같은 내용을 한 번만 세서 이 중복을 못 봤다.
    expect(budget.limits.largeChunkCopies).toBe(1);
    const root = output(healthy);
    for (const name of ["x", "y", "z"])
      writeFileSync(
        join(root, `server/chunks/${name}.js`),
        "same".padEnd(3_000, "x"),
      );
    const roomy = {
      ...limits,
      limits: { ...limits.limits, serverJsBytes: 20_000 },
    };
    const measured = measureBuild(root, roomy.limits);
    expect(measured.largeServerChunks[0].copies).toEqual(
      ["x", "y", "z"].map((name) => join("server", "chunks", `${name}.js`)),
    );
    const { failures } = judgeBuild(measured, roomy);
    expect(failures).toEqual([
      expect.stringMatching(
        /같은 내용의 큰 서버 청크 3벌 > 한도 1: .*x\.js.*y\.js.*z\.js/,
      ),
    ]);
    // 이름이 달라도 내용이 다르면 중복이 아니다.
    writeFileSync(join(root, "server/chunks/z.js"), "diff".padEnd(3_000, "x"));
    const { failures: distinct } = judgeBuild(
      measureBuild(root, roomy.limits),
      { ...roomy, limits: { ...roomy.limits, largeServerChunks: 2 } },
    );
    expect(distinct.join("\n")).toMatch(/같은 내용의 큰 서버 청크 2벌/);
    expect(distinct.join("\n")).not.toMatch(/z\.js/);
  });

  it("checks the separate reasoning cap on author and shared chunks", () => {
    const reasoningLimits = {
      ...limits,
      limits: { ...limits.limits, reasoningMaxChunkBytes: 800 },
    };
    const author =
      "server/chunks/src_lib_examStudy_families_reasoning_leaf_ts_123._.js";
    const shared =
      "server/chunks/src_lib_examStudy_families_reasoning_456._.js";
    const withinCap = measureBuild(output({ ...healthy, [author]: 800 }));
    expect(judgeBuild(withinCap, reasoningLimits).failures).toEqual([]);
    const overCap = measureBuild(
      output({ ...healthy, [author]: 800, [shared]: 801 }),
    );
    expect(overCap).toMatchObject({
      reasoningChunkCount: 2,
      reasoningChunkBytes: 1601,
      reasoningMaxChunk: { bytes: 801 },
    });
    expect(judgeBuild(overCap, reasoningLimits).failures).toEqual([
      expect.stringMatching(/추론 청크 .*801 B > 한도 800 B/),
    ]);
    const missing = measureBuild(output(healthy));
    expect(judgeBuild(missing, reasoningLimits).failures).toEqual([
      expect.stringMatching(/추론 청크를 찾지 못했습니다/),
    ]);
  });

  it("fails when there is nothing to measure", () => {
    const empty = output({ "server/app/page.html": 10 });
    expect(() => measureBuild(empty)).toThrow(/JS/);
    expect(() => measureBuild(join(empty, "missing"))).toThrow();
  });

  it("warns on growth past the recorded baseline without failing", () => {
    const { failures, warnings } = judgeBuild(
      measureBuild(
        output({ ...healthy, "server/chunks/e.js": 1_000 }),
        limits.limits,
      ),
      limits,
    );
    expect(failures).toEqual([]);
    expect(warnings.join("\n")).toMatch(/기준선/);
  });

  it("keeps today's real build inside its own budget", () => {
    // 기준선이 한도 밖이면 첫 빌드부터 막힌다 — 기록한 숫자끼리 앞뒤가 맞아야 한다.
    const { baseline, limits: real } = budget;
    expect(baseline.serverJsBytes).toBeLessThan(real.serverJsBytes);
    expect(baseline.serverMaxChunkBytes).toBeLessThan(real.serverMaxChunkBytes);
    expect(baseline.staticJsBytes).toBeLessThan(real.staticJsBytes);
    expect(baseline.staticMaxChunkBytes).toBeLessThan(real.staticMaxChunkBytes);
    expect(baseline.largeServerChunks).toBeLessThanOrEqual(
      real.largeServerChunks,
    );
    expect(real.serverMaps).toBe(0);
  });
});
