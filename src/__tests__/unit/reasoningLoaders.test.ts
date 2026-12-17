// @vitest-environment node
import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import { win32 } from "node:path";
import { expect, it, vi } from "vitest";
import { pathInside } from "../../../scripts/qa/reasoning-loader-path";
import { reasoningLoaderFixture } from "../helpers/reasoningLoaderFixture";

it("keeps the checked-in bins and loader table in sync with the authoring exports", () => {
  execFileSync(process.execPath, [
    "--import",
    "tsx",
    "scripts/qa/sync-reasoning-loaders.ts",
  ]);
}, 20_000);

it("does not charge growth in shared authored dependencies to either bin", () => {
  const fixture = reasoningLoaderFixture();
  try {
    const bins = fixture.binSnapshot();
    expect(bins).toHaveLength(2);
    const loader = readFileSync(fixture.source("loaders.generated.ts"), "utf8");
    appendFileSync(fixture.source("common.ts"), `/*${"x".repeat(300_000)}*/\n`);
    expect(fixture.run().status).toBe(0);
    expect(fixture.run("--write").status).toBe(0);
    expect(fixture.binSnapshot()).toEqual(bins);
    expect(readFileSync(fixture.source("loaders.generated.ts"), "utf8")).toBe(
      loader,
    );
  } finally {
    fixture.dispose();
  }
}, 20_000);

it("rejects a direct source that exceeds the exclusive hard limit", () => {
  const fixture = reasoningLoaderFixture();
  try {
    appendFileSync(fixture.source("alpha.ts"), `/*${"x".repeat(500_000)}*/\n`);
    const result = fixture.run();
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(
      /직접 출처의 배타 원본이 경성 상한을 넘었습니다.*800000 B/,
    );
  } finally {
    fixture.dispose();
  }
}, 20_000);

it("normalizes TypeScript's Windows paths to the canonical reasoning root", () => {
  const root = String.raw`C:\repo\reasoning`;
  const expected = String.raw`C:\repo\reasoning\m3Reals.ts`;
  expect(pathInside(root, "c:/repo/reasoning/m3Reals.ts", win32)).toBe(
    expected,
  );
  expect(pathInside(root, expected, win32)).toBe(expected);
  expect(
    pathInside(root, "C:/repo/reasoning-old/m3Reals.ts", win32),
  ).toBeUndefined();
});

it("loads the same author objects in the same array order and retries a failed load", async () => {
  const [{ loadReasoningSources }, ...groups] = await Promise.all([
    import("@/lib/examStudy/families/reasoning/loaders.generated"),
    import("@/lib/examStudy/families/reasoning/elementary34"),
    import("@/lib/examStudy/families/reasoning/elementary56"),
    import("@/lib/examStudy/families/reasoning/middle1"),
    import("@/lib/examStudy/families/reasoning/middle12"),
    import("@/lib/examStudy/families/reasoning/middleAdvanced"),
    import("@/lib/examStudy/families/reasoning/middle3"),
  ]);
  const before = Object.assign({}, ...groups) as Record<string, unknown>;
  const after = await loadReasoningSources();
  expect(Object.keys(after).sort()).toEqual(Object.keys(before).sort());
  for (const [key, value] of Object.entries(after))
    expect(value, key).toBe(before[key]);

  const error = new Error("test import failure");
  const load = vi.fn(loadReasoningSources).mockRejectedValueOnce(error);
  vi.doMock("@/lib/examStudy/families/reasoning/loaders.generated", () => ({
    loadReasoningSources: load,
  }));
  try {
    const { loadReasoningCollections } =
      await import("@/lib/examStudy/families/reasoning/collections");
    const failed = loadReasoningCollections();
    expect(loadReasoningCollections()).toBe(failed);
    await expect(failed).rejects.toBe(error);
    const retried = loadReasoningCollections();
    expect(loadReasoningCollections()).toBe(retried);
    const result = await retried;
    expect(result.reasoningAuthors.length).toBeGreaterThan(2_000);
    expect(await loadReasoningCollections()).toBe(result);
    expect(load).toHaveBeenCalledTimes(2);
  } finally {
    vi.doUnmock("@/lib/examStudy/families/reasoning/loaders.generated");
  }
}, 90_000);
