// @vitest-environment node
/**
 * 늘린 판(x1)을 차시 몇 개씩 운영에 올릴 때, 먼저 올린 문항의 외부 ID 와 행 지문이 바뀌지 않는가.
 *
 * 늘린 판은 조건을 유형의 차례대로 고르고(겹침 열쇠가 고를 때마다 늘어난다), 묶음의 명부 판은 묶음에 든 유형으로
 * 정해진다. 그래서 얼리지 않으면 앞의 유형을 고치거나 같은 차시에 유형을 더할 때 올린 문항이 밀린다. 얼린 값
 * (`publishedX1.json` 의 꼴)으로 그것이 막히는지를, 시간이 들지 않게 줄인 확장 판(HC10105 · HC10106 의 유형 몇 개)으로
 * 본다. 고르는 법 · 검산 · 명부 만들기는 실제 코드 그대로다.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  HIGH_EXPANSIONS,
  highExpansionFamilies,
} from "@/lib/examStudy/families/high";
import type { X1Pins } from "@/lib/examStudy/families/high/expansion";
import type { HighExpansion } from "@/lib/examStudy/families/high/spec";
import { stableStringify } from "@/lib/examStudy/identity";
import {
  batchesOf,
  buildManifest,
  unitsOf,
} from "../../../scripts/qa/high-items/adoption/build";
import { readItemManifest } from "../../../scripts/qa/high-items/adoption/entries";
import {
  manifestFaults,
  type Batch,
  type ItemManifest,
} from "../../../scripts/qa/high-items/adoption/manifest";
import {
  pinLessons,
  renderX1Pins,
} from "../../../scripts/qa/high-items/adoption/pin-x1";

const units = unitsOf(JSON.parse(readItemManifest()) as ItemManifest);
const EMPTY: X1Pins = { note: "시험", manifests: [], batches: {}, families: {} };
const X = (lesson: string) => HIGH_EXPANSIONS.find((x) => x.lesson === lesson)!;
/**
 * 늘린 유형 `keys` 개 · 새 구조 `extras` 개로 줄인 확장 판. 문항 수는 유형의 것 그대로다 — 줄이면 고르는 상한
 * (정답 하나에 문항 수의 3분의 1 · 갈래 하나에 절반)이 0 이 되어 고를 수 없다. `count` 는 «문항 수를 바꾸면 멈춘다»에만.
 */
const cut = (
  x: HighExpansion,
  keys: number,
  extras: number,
  count = Infinity,
): HighExpansion => ({
  ...x,
  more: Object.fromEntries(
    Object.entries(x.more)
      .filter(([, m]) => m.count > 0)
      .slice(0, keys)
      .map(([k, m]) => [k, { ...m, count: Math.min(m.count, count) }]),
  ),
  extra: x.extra.slice(0, extras).map((s) => ({
    ...s,
    more: { ...s.more!, count: Math.min(s.more!.count, count) },
  })),
});
const small = (k5 = 2, k6 = 3, e = 1) => [
  cut(X("HC10105"), k5, e),
  cut(X("HC10106"), k6, e),
];
const render = (m: ItemManifest) => JSON.stringify(m, null, 1) + "\n";
const build = (pins: X1Pins, xs: readonly HighExpansion[]) =>
  buildManifest(units, "x1", undefined, {
    families: highExpansionFamilies(pins, xs),
    frozen: pins.batches,
  });
const of = (m: ItemManifest, lesson: string) =>
  m.batches.filter((b) => b.lesson === lesson);
const same = (a: readonly Batch[], b: readonly Batch[]) =>
  expect(stableStringify(a)).toBe(stableStringify(b));

describe("늘린 판 얼리기", () => {
  it("앞 차시부터 얼리면 명부가 한 글자도 바뀌지 않고, 얼린 값은 JSON 으로 그대로 되읽힌다", async () => {
    const xs = small();
    const m0 = render(await build(EMPTY, xs));
    const first = await pinLessons(m0, ["HC10105"], EMPTY, xs);
    expect(first.moved).toEqual([]);
    expect(first.manifest).toBe(m0);
    expect(first.frozenBatches.length).toBeGreaterThan(0);
    const second = await pinLessons(m0, ["HC10106"], first.next, xs);
    expect(second.moved).toEqual([]);
    expect(second.manifest).toBe(m0);
    // 파일로 적은 꼴을 다시 읽어도 같은 명부다.
    const back = JSON.parse(renderX1Pins(second.next)) as X1Pins;
    expect(stableStringify(back)).toBe(stableStringify(second.next));
    expect(render(await build(back, xs))).toBe(m0);
  }, 120_000);

  it("앞 차시의 유형을 더하거나 고쳐도 얼린 차시의 문항은 외부 ID · 행 지문까지 그대로다", async () => {
    const xs = small();
    const m0 = render(await build(EMPTY, xs));
    const pinned = await pinLessons(m0, ["HC10106"], EMPTY, xs);
    const kept = of(JSON.parse(pinned.manifest) as ItemManifest, "HC10106");
    // 앞 차시(HC10105)에 유형을 더하고 문항 수를 늘린다 — 고르는 차례가 바뀐다.
    const wider = [cut(X("HC10105"), 4, 2), cut(X("HC10106"), 3, 1)];
    const m1 = await build(pinned.next, wider);
    same(of(m1, "HC10106"), kept);
    expect(manifestFaults(m1)).toEqual([]);
    // 통과 판 HC10105 · HC10106 을 들인 뒤(2026-12-24) 명부를 두 번 짓는 이 시험이 바쁜 맥에서 160초를 넘었다.
  }, 300_000);

  it("올린 차시에 유형을 더하면 새 묶음이 되고, 올린 묶음은 그대로 · 새 문항은 올린 문항과 겹치지 않는다", async () => {
    const xs = small();
    const m0 = render(await build(EMPTY, xs));
    const pinned = await pinLessons(m0, ["HC10105", "HC10106"], EMPTY, xs);
    const before = of(JSON.parse(pinned.manifest) as ItemManifest, "HC10106");
    const more = [cut(X("HC10105"), 2, 1), cut(X("HC10106"), 6, 2)];
    const m1 = await build(pinned.next, more);
    const after = of(m1, "HC10106");
    const keys = new Set(before.map((b) => b.key));
    same(
      after.filter((b) => keys.has(b.key)),
      before,
    );
    const added = after.filter((b) => !keys.has(b.key));
    expect(added.length).toBeGreaterThan(0);
    for (const b of added) {
      expect(b.familyIds.some((id) => pinned.next.families[id])).toBe(false);
      // 그 형식에 올린 묶음이 있으면 번호를 붙인 새 묶음이다.
      if (before.some((o) => o.format === b.format))
        expect(b.key).toBe(`HC10106-2/${b.format}`);
    }
    // 발문 · 외부 ID 의 겹침은 명부 전체에서 없다(`manifestFaults` 가 발문 지문으로 센다).
    expect(manifestFaults(m1)).toEqual([]);
  }, 120_000);

  it("올린 유형의 글을 고치면 고친 문항만 새 외부 ID 를 받고 나머지 행은 그대로다", async () => {
    const xs = small(0, 3, 0).slice(1);
    const m0 = render(await build(EMPTY, xs));
    const pinned = await pinLessons(m0, ["HC10106"], EMPTY, xs);
    const [id, pin] = Object.entries(pinned.next.families)[0]!;
    // 얼린 글 지문 하나를 바꾸면 그 문항은 «고친 문항»이다(지금 글이 얼린 글과 다르다).
    const edited: X1Pins = {
      ...pinned.next,
      families: {
        ...pinned.next.families,
        [id]: { ...pin, cases: ["0".repeat(16), ...pin.cases.slice(1)] },
      },
    };
    const before = (JSON.parse(m0) as ItemManifest).batches.flatMap((b) => b.rows);
    const after = (await build(edited, xs)).batches.flatMap((b) => b.rows);
    const moved = after.filter(
      (r) => !before.some((o) => o.externalId === r.externalId),
    );
    expect(moved).toHaveLength(1);
    expect(moved[0]!.familyId).toBe(id);
    const keptRows = after.filter((r) => r !== moved[0]);
    expect(
      keptRows.every((r) =>
        before.some((o) => stableStringify(o) === stableStringify(r)),
      ),
    ).toBe(true);
  }, 120_000);

  it("얼린 유형을 지우거나 문항 수를 바꾸면 멈춘다", async () => {
    const xs = small(0, 3, 0).slice(1);
    const m0 = render(await build(EMPTY, xs));
    const pinned = await pinLessons(m0, ["HC10106"], EMPTY, xs);
    expect(() => highExpansionFamilies(pinned.next, small(0, 2, 0).slice(1))).toThrow(
      /얼린 유형이 코드에 없다/,
    );
    expect(() =>
      highExpansionFamilies(pinned.next, [cut(X("HC10106"), 3, 0, 3)]),
    ).toThrow(/얼린 유형의 문항 수/);
  }, 120_000);

  it("묶음 나누기: 올린 묶음은 그 열쇠 · 유형 그대로, 더한 유형은 다음 번호의 묶음으로", () => {
    const f = (id: string) => ({ id }) as never;
    const frozen = {
      "HC10104/객관식": { lesson: "HC10104", format: "객관식", familyIds: ["a", "b"] },
    };
    expect(
      batchesOf("HC10104", "객관식", [f("c"), f("a"), f("b")], frozen).map((b) => [
        b.key,
        b.families.map((x: { id: string }) => x.id),
      ]),
    ).toEqual([
      ["HC10104/객관식", ["a", "b"]],
      ["HC10104-2/객관식", ["c"]],
    ]);
    expect(batchesOf("HC10104", "서술형", [f("d")], frozen).map((b) => b.key)).toEqual([
      "HC10104/서술형",
    ]);
    expect(() => batchesOf("HC10104", "객관식", [f("a")], frozen)).toThrow(
      /올린 묶음의 유형이 코드에 없다/,
    );
  });

  it("제품 코드는 늘린 판의 얼린 값을 부르지 않는다(앱 묶음에 들지 않는다)", () => {
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const p = path.join(dir, name);
        if (statSync(p).isDirectory()) {
          if (name !== "__tests__") walk(p);
        } else if (/\.(ts|tsx)$/.test(name) && !p.endsWith("families/high/expansion.ts")) {
          const text = readFileSync(p, "utf8");
          // 주석에 이름이 나오는 것은 괜찮다. 부르는 것(import · require)만 센다.
          if (/(?:from\s+|import\(\s*|require\(\s*)["'][^"']*(?:families\/high\/expansion|publishedX1\.json)["']/.test(text)) hits.push(p);
        }
      }
    };
    walk("src");
    expect(hits).toEqual([]);
  });
});
