// @vitest-environment node
/** 운영 고등 목록은 회복 명부에서만 나온다. 저장된 목록이 명부와 갈리거나 다른 과목이 섞이면 여기가 운다. */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { expect, it } from "vitest";
import {
  buildLiveEntries,
  ENTRIES_PATH,
  readManifestJson,
  renderLiveEntries,
} from "../../../scripts/qa/high-gap-audit/adoption/live-entries";
import type { Manifest } from "../../../scripts/qa/high-gap-audit/adoption/manifest";
import { countFamilies, familyIdOf } from "@/lib/generator/familyKey";
import { ACTUAL_FORMAT_VERSION } from "@/lib/problem/actualFormat";
import {
  engineProvenanceWith,
  LIVE_HIGH_ENGINE_ENTRIES as ALL_LIVE,
} from "@/lib/problem/engineProvenance";
import highItemEntries from "@/lib/problem/highItemEntries.json";
import {
  buildItemEntries,
  EMPTY_ENTRIES,
  ITEM_ENTRIES_PATH,
  readItemManifest,
  render,
  withRetired,
} from "../../../scripts/qa/high-items/adoption/entries";
import {
  EXPANSION,
  manifestPath,
  type ItemManifest,
} from "../../../scripts/qa/high-items/adoption/manifest";
import { X1_PINS } from "@/lib/examStudy/families/high/expansion";
import { retiredOf } from "../../../scripts/qa/high-items/adoption/published";

const json = readManifestJson();
const manifest = JSON.parse(json) as Manifest;
const itemIds = new Set(
  (highItemEntries.groups as { externalIds: string[] }[]).flatMap(
    (g) => g.externalIds,
  ),
);
const LIVE_HIGH_ENGINE_ENTRIES = ALL_LIVE.filter(
  (e) => !itemIds.has(e.externalId),
);

it("저장된 목록은 명부에서 다시 만든 것과 글자까지 같다", () => {
  expect(readFileSync(ENTRIES_PATH, "utf8")).toBe(
    renderLiveEntries(buildLiveEntries(json)),
  );
});

it("명부의 849행만 있고 명부에서 물러난 옛 행은 없다", () => {
  const listed = LIVE_HIGH_ENGINE_ENTRIES.map((e) => e.externalId);
  expect(new Set(listed).size).toBe(849);
  expect([...listed].sort()).toEqual(
    manifest.rows.map((r) => r.externalId).sort(),
  );
  const kept = new Set(listed);
  const retired = manifest.stored.filter((s) => !kept.has(s.externalId));
  expect(retired).toHaveLength(418);
  expect(new Set(LIVE_HIGH_ENGINE_ENTRIES.map((e) => e.unitId)).size).toBe(25);
});

it("명부의 형식 판은 지금 코드의 형식 판이다", () => {
  expect(manifest.formatVersion).toBe(ACTUAL_FORMAT_VERSION);
});

it("형식 · 엔진 근거 · 차시가 어긋난 명부로는 목록을 만들지 않는다", () => {
  const broken = (edit: (row: Manifest["rows"][number]) => void) => {
    const m = structuredClone(manifest);
    edit(m.rows[0]!);
    return () => buildLiveEntries(JSON.stringify(m));
  };
  expect(broken((r) => (r.actualFormat = "descriptive"))).toThrow();
  expect(broken((r) => (r.metadata.provenance = "ai"))).toThrow();
  expect(broken((r) => (r.section = "없는 차시"))).toThrow("차시가 아니다");
});

it("옛 판과 고친 판은 한 유형으로 센다 — 원 키 78개가 48유형이다", () => {
  const rows = LIVE_HIGH_ENGINE_ENTRIES.map((e) => ({
    id: e.externalId,
    unitId: e.unitId,
    familyKey: e.familyKey,
  }));
  expect(new Set(rows.map((r) => r.familyKey)).size).toBe(78);
  expect(countFamilies(rows)).toBe(48);
  // 묶음 열쇠(같은 발문의 객관식 · 단답형)는 언제나 한 유형 안에 있다.
  const families = new Map<string, Set<string>>();
  for (const r of manifest.rows)
    if (r.groupKey)
      families.set(
        r.groupKey,
        (families.get(r.groupKey) ?? new Set()).add(
          familyIdOf({
            id: r.id,
            unitId: r.unitId,
            familyKey: r.familyKey,
          }),
        ),
      );
  expect(families.size).toBeGreaterThan(300);
  expect([...families.values()].filter((f) => f.size > 1)).toEqual([]);
});

it("새 원작의 목록은 비어 있거나, 채택 명부 · 늘린 판의 얼린 묶음 · 고쳐 바꾼 옛 행에서 만든 것 그대로다", () => {
  const itemsJson = readItemManifest();
  // 늘린 판은 얼린(올린) 묶음만 목록에 든다(`entries.ts --with x1`).
  const pinned = Object.keys(X1_PINS.batches);
  const x1Json = pinned.length
    ? gunzipSync(readFileSync(manifestPath(EXPANSION.edition))).toString("utf8")
    : undefined;
  const made = withRetired(
    buildItemEntries(itemsJson, ...(x1Json ? [{ json: x1Json, batches: pinned }] : [])),
    itemsJson,
  );
  expect([render(EMPTY_ENTRIES), render(made)]).toContain(
    readFileSync(ITEM_ENTRIES_PATH, "utf8"),
  );
  const items = JSON.parse(itemsJson) as ItemManifest;
  const retired = retiredOf(itemsJson);
  const x1 = x1Json
    ? (JSON.parse(x1Json) as ItemManifest).batches.filter((b) => pinned.includes(b.key))
    : [];
  expect(made.source.rows).toBe(
    items.batches.reduce((n, b) => n + b.rows.length, 0),
  );
  if (x1.length)
    expect("editions" in made.source && made.source.editions[0]!.rows).toBe(
      x1.reduce((n, b) => n + b.rows.length, 0),
    );
  expect("retired" in made.source ? made.source.retired : 0).toBe(
    retired.size,
  );
  // 지금 명부의 행과 옛 행이 하나씩, 빠짐 없이 있다.
  const listed = made.groups.flatMap((g) => g.externalIds);
  expect(new Set(listed).size).toBe(listed.length);
  expect([...listed].sort()).toEqual(
    [
      ...[...items.batches, ...x1].flatMap((b) => b.rows.map((r) => r.externalId)),
      ...retired.keys(),
    ].sort(),
  );
  // 회복한 행과 외부 ID도 유형 키도 겹치지 않는다.
  const old = new Set(
    LIVE_HIGH_ENGINE_ENTRIES.flatMap((e) => [e.externalId, e.familyKey]),
  );
  expect(
    made.groups
      .flatMap((g) => [g.familyKey, ...g.externalIds])
      .filter((k) => old.has(k)),
  ).toEqual([]);
  expect(() => engineProvenanceWith(ALL_LIVE)).not.toThrow();
});
