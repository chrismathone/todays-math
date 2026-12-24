// @vitest-environment node
/**
 * 이번 공개에서 뺀 문항(`scripts/qa/high-items/adoption/withheld.json` — 정답과 해설 별책의 풀이 한 항목이 한 쪽을
 * 넘어 교재 조판이 멈추는 것, 2026-12-25 총괄 msg_afaad724dde2)이 두 명부에서 행으로 나오지 않고, 생성 요청에는
 * 남아 다시 만들 때 건너뛰는가. 글을 줄이지 않고 행만 뺐다.
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { expect, it, vi } from "vitest";
import WITHHELD from "../../../scripts/qa/high-items/adoption/withheld.json";
import { MANIFEST_PATH, replayBatch, type ItemManifest } from "../../../scripts/qa/high-items/adoption/manifest";

vi.mock("server-only", () => ({}));

const read = (file: string) => JSON.parse(gunzipSync(readFileSync(file)).toString("utf8")) as ItemManifest;
const published = read(MANIFEST_PATH);
const x1 = read("scripts/qa/reports/high-common1-items-x1/manifest.json.gz");
const items = (WITHHELD as { items: { externalId: string; edition: string; lesson: string; heightMm: number; limitMm: number }[] }).items;

it("뺀 문항은 그 판의 명부에 행이 없고, 생성 요청 하나에만 «뺐다»로 적혀 있다", () => {
  expect(new Set(items.map((i) => i.externalId)).size).toBe(items.length);
  for (const i of items) {
    const m = i.edition === "x1" ? x1 : published;
    expect(m.batches.some((b) => b.rows.some((r) => r.externalId === i.externalId)), i.externalId).toBe(false);
    const at = m.batches.flatMap((b) => b.recipes.filter((r) => r.withheld?.includes(i.externalId)));
    expect(at, i.externalId).toHaveLength(1);
    expect(m.batches.find((b) => b.recipes.includes(at[0]!))!.lesson).toBe(i.lesson);
    // 잰 값은 한 쪽의 자리를 넘는다(잰 도구 `solution-heights.ts`).
    expect(i.heightMm).toBeGreaterThan(i.limitMm);
  }
  // 요청에 «뺐다»로 적힌 것은 모두 이 목록에 있다.
  const listed = new Set(items.map((i) => i.externalId));
  for (const m of [published, x1])
    for (const id of m.batches.flatMap((b) => b.recipes.flatMap((r) => r.withheld ?? [])))
      expect(listed.has(id), id).toBe(true);
});

it("차시마다 뺀 수 — 공개할 행은 4,668(늘린 판 4,392 · 첫 공개 두 차시 276)", () => {
  const count = (lesson: string) => items.filter((i) => i.lesson === lesson).length;
  expect(Object.fromEntries([...new Set(items.map((i) => i.lesson))].sort().map((l) => [l, count(l)]))).toEqual({
    HC10104: 5,
    HC10111: 5,
    HC10113: 7,
    HC10202: 7,
    HC10216: 18,
    HC10218: 5,
    HC10219: 8,
    HC10220: 21,
    HC10222: 6,
    HC10301: 1,
  });
  const rows = (m: ItemManifest, lessons?: readonly string[]) =>
    m.batches.filter((b) => !lessons || lessons.includes(b.lesson)).reduce((n, b) => n + b.rows.length, 0);
  expect(rows(x1)).toBe(4451 - 59);
  expect(rows(published, ["HC10216", "HC10222"])).toBe(300 - 24);
});

it("다시 만들면 뺀 문항은 건너뛰고 나머지는 명부와 같다(HC10222 서술형)", async () => {
  const b = published.batches.find((x) => x.key === "HC10222/서술형")!;
  const made = await replayBatch(b);
  expect(made.map((i) => i.externalId)).toEqual(b.rows.map((r) => r.externalId));
  expect(made).toHaveLength(44);
}, 120_000);
