// @vitest-environment node
import { execFileSync } from "node:child_process";
import { expect, it, vi } from "vitest";

it("keeps the checked-in bins and loader table in sync with the authoring exports", () => {
  execFileSync(process.execPath, [
    "--import",
    "tsx",
    "scripts/qa/sync-reasoning-loaders.ts",
  ]);
}, 20_000);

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
  for (const [key, value] of Object.entries(after)) {
    const original = before[key];
    if (Array.isArray(value) && Array.isArray(original)) {
      expect(value.length, key).toBe(original.length);
      expect(
        value.every((item, index) => item === original[index]),
        key,
      ).toBe(true);
    } else {
      expect(value, key).toBe(original);
    }
  }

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
