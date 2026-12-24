/**
 * 공개한 유형은 모두 얼려 있다(`published.json` — `pin.ts --add`). 얼리지 않은 유형은 엔진 판이나 글이 바뀌면
 * 공개한 문항의 외부 ID · 행 지문이 그대로 바뀌어, 교체 도구(`swap.ts`)가 «같은 ID의 지문이 바뀌었다»로 멈춘다.
 * 손으로 얼리던 것을 시험으로 지킨다.
 */
import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { readItemManifest } from "../../../scripts/qa/high-items/adoption/entries";
import type { ItemManifest } from "../../../scripts/qa/high-items/adoption/manifest";
import {
  publishedPath,
  publishedShas,
  readPublished,
} from "../../../scripts/qa/high-items/adoption/published";
import PINS from "@/lib/examStudy/families/high/published.json";

const pins = PINS as {
  manifests: { sha256: string; families: number }[];
  families: Record<string, { version: string; cases: string[] }>;
};
const familiesOf = (m: ItemManifest) =>
  new Set(
    m.batches.flatMap((b) => [
      ...b.familyIds,
      ...b.recipes.flatMap((r) => r.familyIds ?? []),
    ]),
  );

describe("공개한 유형의 얼림", () => {
  const now = JSON.parse(readItemManifest()) as ItemManifest;

  it("지금 명부의 유형은 모두 얼려 있고, 얼린 유형은 모두 명부에 있다", () => {
    const used = familiesOf(now);
    expect([...used].filter((id) => !pins.families[id])).toEqual([]);
    expect(Object.keys(pins.families).filter((id) => !used.has(id))).toEqual([]);
  });

  it("얼린 판마다 공개한 명부가 보관돼 있고, 그 명부의 유형 수가 맞다", () => {
    const seen = new Set<string>();
    for (const m of pins.manifests) {
      expect(existsSync(publishedPath(m.sha256))).toBe(true);
      const json = readPublished(m.sha256);
      const fresh = [...familiesOf(JSON.parse(json) as ItemManifest)].filter(
        (id) => !seen.has(id),
      );
      expect(fresh).toHaveLength(m.families);
      for (const id of fresh) seen.add(id);
    }
    expect(seen.size).toBe(Object.keys(pins.families).length);
  });

  it("보관한 명부는 모두 얼린 판에 적혀 있다 — 공개하지 않은 명부를 보관하지 않는다", () => {
    expect(publishedShas().sort()).toEqual(
      pins.manifests.map((m) => m.sha256).sort(),
    );
    for (const sha of publishedShas())
      expect(gunzipSync(readFileSync(publishedPath(sha))).length).toBeGreaterThan(0);
  });
});
